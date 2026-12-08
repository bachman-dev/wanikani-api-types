import { type ConstantObject, type OpenApiDocument, type SchemaObject, refName } from "./openapi.js";

/** Lookups of a document's components. */
export interface ComponentIndex {
  /** The schema components, keyed by name. */
  readonly schemas: ReadonlyMap<string, SchemaObject>;

  /** The constant components, keyed by name. */
  readonly constants: ReadonlyMap<string, ConstantObject>;
}

/** Keys that document a schema or configure its generation, without affecting what it validates. */
export const ANNOTATION_KEYS: ReadonlySet<string> = new Set([
  "deprecated",
  "description",
  "externalDocs",
  "title",
  "x-inline",
  "x-module",
  "x-remarks",
  "x-type-guard",
]);

/**
 * Indexes the components of a document.
 *
 * @param document An OpenAPI document
 * @returns Lookups of its components
 */
export function indexComponents(document: Pick<OpenApiDocument, "components">): ComponentIndex {
  return {
    schemas: new Map(Object.entries(document.components.schemas ?? {})),
    constants: new Map(Object.entries(document.components["x-constants"] ?? {})),
  };
}

/**
 * Gets a schema component.
 *
 * @param name The component's name
 * @param components The document's components
 * @returns The component's schema
 * @throws {Error} If there's no such component
 */
export function schemaComponent(name: string, components: ComponentIndex): SchemaObject {
  const schema = components.schemas.get(name);
  if (schema === undefined) {
    throw new Error(`There's no schema component named ${name}`);
  }
  return schema;
}

/**
 * Lists the keys of a schema object that affect what it validates, i.e. all but annotations.
 *
 * @param schema A schema object
 * @returns The keys
 */
export function validationKeys(schema: SchemaObject): string[] {
  return Object.keys(schema).filter((key) => !ANNOTATION_KEYS.has(key));
}

/**
 * Checks whether a schema object only allows `null`, i.e. `{ type: "null" }`.
 *
 * @param schema A schema object
 * @returns Whether it's a `null` schema
 */
export function isNullSchema(schema: SchemaObject): boolean {
  return schema.type === "null" && validationKeys(schema).length === 1;
}

/**
 * Checks whether a component is an alias: a reference to another component, with nothing but annotations.
 *
 * @param schema A component's schema
 * @returns Whether it's an alias
 */
export function isAlias(schema: SchemaObject): boolean {
  return schema.$ref !== undefined && schema["x-inline"] !== true && validationKeys(schema).length === 1;
}

/**
 * Follows aliases to the component they name.
 *
 * @param name A schema component's name
 * @param components The document's components
 * @returns The name of the first component that isn't an alias
 * @throws {Error} If a component doesn't exist
 */
export function resolveAlias(name: string, components: ComponentIndex): string {
  const seen = new Set<string>();
  let current = name;
  let schema = schemaComponent(current, components);
  while (isAlias(schema) && schema.$ref !== undefined && !seen.has(current)) {
    seen.add(current);
    current = refName(schema.$ref);
    schema = schemaComponent(current, components);
  }
  return current;
}
