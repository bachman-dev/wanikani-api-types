/*
Generates the Zod (Mini) schema in `src/` from @bachman-dev/wanikani-api-schema. Run with `pnpm generate`, which calls
`wanikani-api-schema generate --generator ./generator/index.ts`.

Hand-written custom messages live in `src/<revision>/lang/`, exported under the message names used by the schema.
*/

import {
  type Bound,
  type Definition,
  type Module,
  type ModuleScope,
  type Property,
  type Revision,
  type SchemaDefinition,
  type SchemaObject,
  type StringShape,
  createModuleScope,
  defineGenerator,
  hasDeprecatedProperties,
  joinBlocks,
  numberChecks,
  renderImport,
  renderJsDoc,
  renderKey,
  renderLiteral,
  shapeOf,
} from "@bachman-dev/wanikani-api-schema/core";
import { format } from "oxfmt";

import formatConfig from "../../../oxfmt.config.ts";

/** State for generating one module. */
interface Context {
  readonly revision: Revision;

  /** Tracks components used from other modules. */
  readonly scope: ModuleScope;

  /** Constants used by the module, imported from the types package. */
  readonly constants: Set<string>;

  /** Whether the module uses custom messages. */
  usesMessages: boolean;
}

function typesPackage(revision: Revision): string {
  return `@bachman-dev/wanikani-api-types/${revision.folder}`;
}

function renderMessage(message: string | undefined, context: Context): string {
  if (message === undefined) {
    return "";
  }
  context.usesMessages = true;
  return `, { error: m.${message} }`;
}

function renderBound(bound: Bound, context: Context): string {
  if (bound.constant === undefined) {
    return String(bound.value);
  }
  context.constants.add(bound.constant);
  return bound.constant;
}

function renderEntries(
  entries: Iterable<Property>,
  render: (property: Property) => string,
  spreads: readonly string[] = [],
): string {
  const lines = [...entries].map((property) => {
    const docs = renderJsDoc(property.schema);
    const entry = `${renderKey(property.key)}: ${render(property)},`;
    return docs === "" ? entry : `${docs}\n${entry}`;
  });
  return `{\n${[...spreads.map((spread) => `...${spread}.shape,`), ...lines].join("\n")}\n}`;
}

function renderString(shape: StringShape, brand: string | undefined): string {
  const string = shape.trim ? "z.string().check(z.trim())" : "z.string()";
  let rendered = string;
  if (shape.format === "date-time") {
    const timestamp = "z.iso.datetime({ offset: true })";
    rendered = shape.trim ? `z.pipe(${string}, ${timestamp})` : timestamp;
  }
  if (brand === undefined) {
    return rendered;
  }
  return `z.pipe(${rendered},\n// oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- Validated above\nz.transform((value) => value as ${brand}))`;
}

function renderSchema(schema: SchemaObject, context: Context, brand?: string): string {
  const render = (inner: SchemaObject): string => renderSchema(inner, context);
  const renderList = (schemas: readonly SchemaObject[]): string =>
    `[${schemas.map((inner) => render(inner)).join(", ")}]`;
  const renderProperty = (property: Property): string =>
    property.optional ? `z.exactOptional(${render(property.schema)})` : render(property.schema);

  const shape = shapeOf(schema, context.revision.components);
  switch (shape.kind) {
    case "$ref":
      return shape.inline ? render(shape.schema) : context.scope.use(shape.name);
    case "const":
      return `z.literal(${renderLiteral(shape.value)})`;
    case "string":
      return renderString(shape, brand);
    case "number": {
      const checks = numberChecks(shape, context.revision.components);
      const base = shape.base === undefined ? "z.number()" : context.scope.use(shape.base);
      const rendered: string[] = [];
      if (checks.integer) {
        rendered.push("z.int()");
      }
      if (checks.minimum !== undefined) {
        rendered.push(`z.minimum(${renderBound(checks.minimum, context)})`);
      }
      if (checks.maximum !== undefined) {
        rendered.push(`z.maximum(${renderBound(checks.maximum, context)})`);
      }
      return rendered.length === 0 ? base : `${base}.check(${rendered.join(", ")})`;
    }
    case "boolean":
    case "date":
      return `z.${shape.kind}()`;
    case "not":
      return "z.never()";
    case "enum":
      return `z.enum([${shape.values.map((value) => renderLiteral(value)).join(", ")}])`;
    case "array":
      return `z.array(${render(shape.items)})`;
    case "tuple": {
      const items = renderList(shape.prefixItems.map((item) => item.schema));
      const tuple =
        shape.items === undefined ? `z.tuple(${items})` : `z.tuple(${items}, ${render(shape.items.schema)})`;
      if (shape.unique === undefined) {
        return tuple;
      }
      const message = renderMessage(shape.unique.message, context);
      return `${tuple}.check(z.refine((items) => new Set(items).size === items.length${message}))`;
    }
    case "nullable":
      return `z.nullable(${render(shape.schema)})`;
    case "object": {
      const spreads = shape.extends.map((parent) => context.scope.use(parent));
      return `z.object(${renderEntries(shape.properties, renderProperty, spreads)})`;
    }
    case "partial": {
      // N.b. z.partial() wraps entries with z.optional(), which would allow properties to be explicitly `undefined`
      const name = context.scope.use(shape.source);
      const entries = renderEntries(shape.properties, (property) => `z.exactOptional(${name}.shape.${property.key})`);
      return `z.object(${entries})`;
    }
    case "anyOf":
    case "oneOf":
      return shape.discriminator === undefined
        ? `z.union(${renderList(shape.schemas)}${renderMessage(shape.message, context)})`
        : `z.discriminatedUnion(${renderLiteral(shape.discriminator)}, ${renderList(shape.schemas)}${renderMessage(shape.message, context)})`;
    case "allOf": {
      // N.b. Zod throws an error for unmergeable intersections rather than reporting an issue, so there's no message
      const [first, ...rest] = shape.schemas;
      if (first === undefined) {
        throw new Error("An allOf needs at least one schema");
      }
      let rendered = render(first);
      for (const option of rest) {
        rendered = `z.intersection(${rendered}, ${render(option)})`;
      }
      return rendered;
    }
    default:
      throw new Error(`Unsupported shape: ${JSON.stringify(shape satisfies never)}`);
  }
}

function renderTypeGuard(definition: SchemaDefinition): string {
  const docs = renderJsDoc(
    { description: "A type guard that checks if the given value matches the type predicate." },
    {
      tags: ["@param value An unknown value", "@returns A type predicate"],
    },
  );
  const { name } = definition;
  return `${docs}\n// @__NO_SIDE_EFFECTS__\nexport function is${name}(value: unknown): value is ${name} {\n  return z.validate(${name}, value);\n}`;
}

function renderValue(definition: SchemaDefinition, context: Context): string {
  const { name, schema } = definition;
  const shape = shapeOf(schema, context.revision.components);
  const rendered = renderSchema(schema, context, shape.kind === "string" && shape.brand ? name : undefined);
  if (shape.kind === "number" && shape.base === undefined) {
    // N.b. z.toZod() can't match `number & {}` with the `number` Zod infers, though they're identical at runtime
    const directive =
      "// oxlint-disable-next-line typescript/consistent-type-assertions -- `number & {}` is identical to `number` at runtime";
    return `${directive}\nexport const ${name} = ${rendered} as z.ZodMiniType<Types.${name}>;`;
  }
  return `export const ${name} = z.toZod<Types.${name}>()(${rendered});`;
}

function renderDefinition(definition: Definition, context: Context): string {
  const docs = renderJsDoc(definition.docs);
  switch (definition.kind) {
    case "alias": {
      const { name } = definition;
      return `${docs}
export type ${name} = Types.${name};
export const ${name} = ${context.scope.use(definition.target)};`;
    }
    case "constant":
      // Constants are re-exported from the types package, see generateModule()
      return "";
    case "schema": {
      const declaration = `${docs}\nexport type ${definition.name} = Types.${definition.name};\n${renderValue(definition, context)}`;
      return definition.typeGuard ? `${declaration}\n\n${renderTypeGuard(definition)}` : declaration;
    }
    default:
      throw new Error(`Unsupported definition: ${JSON.stringify(definition satisfies never)}`);
  }
}

function generateModule(module: Module, revision: Revision): string {
  const context: Context = {
    revision,
    scope: createModuleScope(module, revision),
    constants: new Set(),
    usesMessages: false,
  };

  const definitions = module.definitions.map((definition) => renderDefinition(definition, context));
  const hasSchema = module.definitions.some((definition) => definition.kind !== "constant");
  const constants = module.definitions
    .filter((definition) => definition.kind === "constant")
    .map((definition) => definition.name);

  const directives = [
    hasDeprecatedProperties(module)
      ? "/* oxlint-disable typescript/no-deprecated -- The API still returns deprecated properties, so they're validated */"
      : "",
    module.definitions.some((definition) => definition.kind === "alias")
      ? "/* oxlint-disable unicorn/prefer-export-from -- Aliases are declared, rather than re-exported, so they're documented */"
      : "",
  ];
  const imports = [
    hasSchema ? `import type * as Types from "${typesPackage(revision)}";\nimport * as z from "zod/mini";` : "",
    renderImport(context.constants, typesPackage(revision)),
    context.usesMessages ? `import * as m from "./lang/index.js";` : "",
    ...[...context.scope.imports()].map(([importedModule, names]) =>
      renderImport(names, `./${importedModule.name}.js`),
    ),
  ];
  const reexports = constants.length > 0 ? `export { ${constants.join(", ")} } from "${typesPackage(revision)}";` : "";

  return joinBlocks([
    directives.filter((line) => line !== "").join("\n"),
    imports.filter((line) => line !== "").join("\n"),
    reexports,
    ...definitions,
  ]);
}

function generateRevisionIndex(revision: Revision): string {
  return joinBlocks([
    `// oxlint-disable oxc/no-barrel-file -- This is an entrypoint for the ${revision.folder} API revision`,
    revision.modules.map((module) => `export * from "./${module.name}.js";`).join("\n"),
  ]);
}

function generateRootIndex(revision: Revision): string {
  return joinBlocks([
    "// oxlint-disable oxc/no-barrel-file -- This is an entrypoint for the package",
    "/*\nThis file exports all the types available in the recommended API revision. Thereby, things MAY break in the future.\nTry sticking to imports from a specific revision.\n*/",
    `export * from "./${revision.folder}/index.js";`,
  ]);
}

export default defineGenerator({
  name: "zod",
  module: generateModule,
  revisionIndex: generateRevisionIndex,
  rootIndex: generateRootIndex,
  format: async (filePath, contents) => {
    const result = await format(filePath, contents, formatConfig);
    if (result.errors.length > 0) {
      throw new Error(`Failed to format ${filePath}: ${JSON.stringify(result.errors)}`);
    }
    return result.code;
  },
});
