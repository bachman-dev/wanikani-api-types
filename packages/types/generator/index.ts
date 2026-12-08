/*
Generates the type definitions in `src/` from @bachman-dev/wanikani-api-schema. Run with `pnpm generate`, which calls
`wanikani-api-schema generate --generator ./generator/index.ts`.
*/

import {
  type ConstantDefinition,
  type Definition,
  type Module,
  type ModuleScope,
  type Property,
  type Revision,
  type SchemaDefinition,
  type SchemaObject,
  type Shape,
  createModuleScope,
  defineGenerator,
  joinBlocks,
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
}

/**
 * Determines the shape of a schema, looking through references to inline components, which are generated in place.
 *
 * @param schema The schema
 * @param context The module's context
 * @returns The schema's shape
 */
function effectiveShape(schema: SchemaObject, context: Context): Shape {
  const shape = shapeOf(schema, context.revision.components);
  return shape.kind === "$ref" && shape.inline ? effectiveShape(shape.schema, context) : shape;
}

/**
 * Checks whether a type needs parentheses when used as an operand of `&`.
 *
 * @param shape The type's shape
 * @returns Whether parentheses are needed
 */
function needsParentheses(shape: Shape): boolean {
  switch (shape.kind) {
    case "anyOf":
    case "nullable":
    case "oneOf":
      return true;
    case "enum":
      return shape.values.length > 1;
    default:
      return false;
  }
}

/**
 * Checks whether a type needs parentheses when used as an array item.
 *
 * @param shape The type's shape
 * @returns Whether parentheses are needed
 */
function needsArrayParentheses(shape: Shape): boolean {
  return needsParentheses(shape) || shape.kind === "allOf" || (shape.kind === "object" && shape.extends.length > 0);
}

function renderProperties(properties: readonly Property[], render: (schema: SchemaObject) => string): string {
  const lines = properties.map((property) => {
    const docs = renderJsDoc(property.schema);
    const declaration = `${renderKey(property.key)}${property.optional ? "?" : ""}: ${render(property.schema)};`;
    return docs === "" ? declaration : `${docs}\n${declaration}`;
  });
  return `{\n${lines.join("\n\n")}\n}`;
}

function renderLabel(label: string | undefined): string {
  return label === undefined ? "" : `${label}: `;
}

function renderType(schema: SchemaObject, context: Context): string {
  const render = (inner: SchemaObject): string => renderType(inner, context);
  const wrap = (inner: SchemaObject, needed: (shape: Shape) => boolean): string =>
    needed(effectiveShape(inner, context)) ? `(${render(inner)})` : render(inner);
  const renderOperand = (inner: SchemaObject): string => wrap(inner, needsParentheses);
  const renderArrayItem = (inner: SchemaObject): string => wrap(inner, needsArrayParentheses);

  const shape = shapeOf(schema, context.revision.components);
  switch (shape.kind) {
    case "$ref":
      return shape.inline ? render(shape.schema) : context.scope.use(shape.name);
    case "const":
      return renderLiteral(shape.value);
    case "boolean":
    case "number":
    case "string":
      return shape.kind;
    case "not":
      return "never";
    case "date":
      return "Date";
    case "enum":
      return shape.values.map((value) => renderLiteral(value)).join(" | ");
    case "array":
      return `${renderArrayItem(shape.items)}[]`;
    case "tuple": {
      const items = shape.prefixItems.map((item) => `${renderLabel(item.label)}${render(item.schema)}`);
      if (shape.items !== undefined) {
        items.push(`...${renderLabel(shape.items.label)}${renderArrayItem(shape.items.schema)}[]`);
      }
      return `[${items.join(", ")}]`;
    }
    case "nullable":
      return `${render(shape.schema)} | null`;
    case "object":
      return [
        ...shape.extends.map((parent) => context.scope.use(parent)),
        renderProperties(shape.properties, render),
      ].join(" & ");
    case "partial":
      return `Partial<${context.scope.use(shape.source)}>`;
    case "anyOf":
    case "oneOf":
      return shape.schemas.map((option) => render(option)).join(" | ");
    case "allOf":
      return shape.schemas.map((option) => renderOperand(option)).join(" & ");
    default:
      throw new Error(`Unsupported shape: ${JSON.stringify(shape satisfies never)}`);
  }
}

function brandSymbolName(definition: Definition): string {
  return `${definition.name.charAt(0).toLowerCase()}${definition.name.slice(1)}Brand`;
}

function isBranded(definition: Definition, revision: Revision): boolean {
  if (definition.kind !== "schema") {
    return false;
  }
  const shape = shapeOf(definition.schema, revision.components);
  return shape.kind === "string" && shape.brand;
}

function renderDefinitionType(definition: SchemaDefinition, context: Context): string {
  const { name, schema } = definition;
  const shape = shapeOf(schema, context.revision.components);
  switch (shape.kind) {
    case "object": {
      const parents = shape.extends.map((parent) => context.scope.use(parent));
      const heritage = parents.length > 0 ? ` extends ${parents.join(", ")}` : "";
      const body = renderProperties(shape.properties, (inner) => renderType(inner, context));
      return `export interface ${name}${heritage} ${body}`;
    }
    case "number":
      // N.b. `& {}` keeps the type's name (and docs) when it's displayed, instead of collapsing it into `number`
      return `export type ${name} = number & {};`;
    case "string":
      return shape.brand
        ? `export type ${name} = string & { readonly [${brandSymbolName(definition)}]: ${renderLiteral(name)} };`
        : `export type ${name} = string;`;
    default:
      return `export type ${name} = ${renderType(schema, context)};`;
  }
}

function renderConstant(definition: ConstantDefinition, context: Context): string {
  const annotation = definition.type === undefined ? "" : `: ${context.scope.use(definition.type)}`;
  return `export const ${definition.name}${annotation} = ${renderLiteral(definition.value)};`;
}

function renderDefinition(definition: Definition, context: Context): string {
  const docs = renderJsDoc(definition.docs);
  switch (definition.kind) {
    case "alias":
      return `${docs}\nexport type ${definition.name} = ${context.scope.use(definition.target)};`;
    case "constant":
      return `${docs}\n${renderConstant(definition, context)}`;
    case "schema":
      return `${docs}\n${renderDefinitionType(definition, context)}`;
    default:
      throw new Error(`Unsupported definition: ${JSON.stringify(definition satisfies never)}`);
  }
}

function generateModule(module: Module, revision: Revision): string {
  const context: Context = { revision, scope: createModuleScope(module, revision) };

  const brands = module.definitions
    .filter((definition) => isBranded(definition, revision))
    .map((definition) => {
      const docs = `/** A type-only symbol used to brand {@link ${definition.name}}, so a plain \`string\` can't be mistaken for one. */`;
      return `${docs}\ndeclare const ${brandSymbolName(definition)}: unique symbol;`;
    });
  const definitions = module.definitions.map((definition) => renderDefinition(definition, context));
  const imports = [...context.scope.imports()].map(([importedModule, names]) =>
    renderImport(names, `./${importedModule.name}.js`, { type: true }),
  );

  return joinBlocks([imports.join("\n"), ...brands, ...definitions]);
}

function generateRevisionIndex(revision: Revision): string {
  const exports = revision.modules.map((module) => {
    const hasValues = module.definitions.some((definition) => definition.kind === "constant");
    return `export ${hasValues ? "*" : "type *"} from "./${module.name}.js";`;
  });
  return joinBlocks([
    `// oxlint-disable oxc/no-barrel-file -- This is an entrypoint for the ${revision.folder} API revision`,
    exports.join("\n"),
  ]);
}

function generateRootIndex(revision: Revision): string {
  return joinBlocks([
    "/*\nThis file exports all the types available in the recommended API revision. Thereby, things MAY break in the future.\nTry sticking to imports from a specific revision.\n*/",
    `export * from "./${revision.folder}/index.js";`,
  ]);
}

export default defineGenerator({
  name: "types",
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
