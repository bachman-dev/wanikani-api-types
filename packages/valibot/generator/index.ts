/*
Generates the Valibot schema in `src/` from @bachman-dev/wanikani-api-schema. Run with `pnpm generate`, which calls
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
  return `, m.${message}`;
}

function renderBound(bound: Bound, context: Context): string {
  if (bound.constant === undefined) {
    return String(bound.value);
  }
  context.constants.add(bound.constant);
  return bound.constant;
}

function renderEntries(entries: Iterable<Property>, render: (property: Property) => string): string {
  const lines = [...entries].map((property) => {
    const docs = renderJsDoc(property.schema);
    const entry = `${renderKey(property.key)}: ${render(property)},`;
    return docs === "" ? entry : `${docs}\n${entry}`;
  });
  return `{\n${lines.join("\n")}\n}`;
}

function renderString(shape: StringShape, brand: string | undefined): string {
  const actions = ["v.string()"];
  if (shape.trim) {
    actions.push("v.trim()");
  }
  if (shape.format === "date-time") {
    actions.push("v.isoTimestamp()");
  }
  if (brand !== undefined) {
    actions.push(
      `// oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- Validated above\nv.transform((input) => input as ${brand})`,
    );
  }
  return actions.length === 1 ? "v.string()" : `v.pipe(${actions.join(",\n")})`;
}

function renderSchema(schema: SchemaObject, context: Context, brand?: string): string {
  const render = (inner: SchemaObject): string => renderSchema(inner, context);
  const renderList = (schemas: readonly SchemaObject[]): string =>
    `[${schemas.map((inner) => render(inner)).join(", ")}]`;
  const renderProperty = (property: Property): string =>
    property.optional ? `v.exactOptional(${render(property.schema)})` : render(property.schema);

  const shape = shapeOf(schema, context.revision.components);
  switch (shape.kind) {
    case "$ref":
      return shape.inline ? render(shape.schema) : context.scope.use(shape.name);
    case "const":
      return `v.literal(${renderLiteral(shape.value)})`;
    case "string":
      return renderString(shape, brand);
    case "number": {
      const checks = numberChecks(shape, context.revision.components);
      const actions = [shape.base === undefined ? "v.number()" : context.scope.use(shape.base)];
      if (checks.integer) {
        actions.push("v.safeInteger()");
      }
      if (checks.minimum !== undefined) {
        actions.push(`v.minValue(${renderBound(checks.minimum, context)})`);
      }
      if (checks.maximum !== undefined) {
        actions.push(`v.maxValue(${renderBound(checks.maximum, context)})`);
      }
      return actions.length === 1 ? actions.join("") : `v.pipe(${actions.join(",\n")})`;
    }
    case "boolean":
    case "date":
      return `v.${shape.kind}()`;
    case "not":
      return "v.never()";
    case "enum":
      return `v.picklist([${shape.values.map((value) => renderLiteral(value)).join(", ")}])`;
    case "array":
      return `v.array(${render(shape.items)})`;
    case "tuple": {
      const items = renderList(shape.prefixItems.map((item) => item.schema));
      const tuple =
        shape.items === undefined ? `v.tuple(${items})` : `v.tupleWithRest(${items}, ${render(shape.items.schema)})`;
      if (shape.unique === undefined) {
        return tuple;
      }
      const unique = "(item, index, array) => array.indexOf(item) === index";
      return `v.pipe(${tuple}, v.checkItems(${unique}${renderMessage(shape.unique.message, context)}))`;
    }
    case "nullable":
      return `v.nullable(${render(shape.schema)})`;
    case "object": {
      const entries = renderEntries(shape.properties, renderProperty);
      if (shape.extends.length === 0) {
        return `v.object(${entries})`;
      }
      const parents = shape.extends.map((parent) => context.scope.use(parent));
      return `v.object(v.entriesFromObjects([${parents.join(", ")}, v.object(${entries})]))`;
    }
    case "partial": {
      // N.b. v.partial() wraps entries with v.optional(), which would allow properties to be explicitly `undefined`
      const name = context.scope.use(shape.source);
      const entries = renderEntries(shape.properties, (property) => `v.exactOptional(${name}.entries.${property.key})`);
      return `v.object(${entries})`;
    }
    case "anyOf":
    case "oneOf":
      return shape.discriminator === undefined
        ? `v.union(${renderList(shape.schemas)}${renderMessage(shape.message, context)})`
        : `v.variant(${renderLiteral(shape.discriminator)}, ${renderList(shape.schemas)}${renderMessage(shape.message, context)})`;
    case "allOf":
      return `v.intersect(${renderList(shape.schemas)}${renderMessage(shape.message, context)})`;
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
  return `${docs}\n// @__NO_SIDE_EFFECTS__\nexport function is${name}(value: unknown): value is ${name} {\n  return v.is(${name}, value);\n}`;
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
      const { name, schema } = definition;
      const shape = shapeOf(schema, context.revision.components);
      const brand = shape.kind === "string" && shape.brand ? name : undefined;
      const declaration = `${docs}\nexport type ${name} = Types.${name};\nexport const ${name} = ${renderSchema(schema, context, brand)};`;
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
    hasSchema ? `import type * as Types from "${typesPackage(revision)}";\nimport * as v from "valibot";` : "",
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
    "/*\nThis file exports all the types available in the recommended API revision. Thereby, things MAY break in the future.\nTry sticking to imports from a specific revision.\n*/",
    `export * from "./${revision.folder}/index.js";`,
  ]);
}

export default defineGenerator({
  name: "valibot",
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
