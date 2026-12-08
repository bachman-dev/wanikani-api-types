import type { ComponentIndex } from "./components.js";
import { type SchemaObject, refName } from "./openapi.js";
import { objectProperties } from "./shape.js";

/**
 * Fills in a schema's keywords derived from extensions: `minimum` and `maximum` from the constants named by
 * `x-minimum-ref` and `x-maximum-ref`, and the properties of `x-partial-of` objects.
 *
 * @param schema A schema object
 * @param components The document's components
 * @param problems Problems found while resolving are added to this list
 * @param path The schema's location in the document, used in problems
 * @returns The resolved schema
 */
export default function resolveSchema(
  schema: SchemaObject,
  components: ComponentIndex,
  problems: string[],
  path: string,
): SchemaObject {
  const map = (inner: SchemaObject, key: string): SchemaObject =>
    resolveSchema(inner, components, problems, `${path}.${key}`);
  const bound = (key: "maximum" | "minimum", refKey: "x-maximum-ref" | "x-minimum-ref"): number | undefined => {
    const ref = schema[refKey];
    const value = ref === undefined ? undefined : components.constants.get(refName(ref))?.const;
    if (typeof value !== "number") {
      return schema[key];
    }
    if (schema[key] !== undefined && schema[key] !== value) {
      problems.push(`${path} has a ${key} of ${schema[key]}, but ${refKey} names a constant of ${value}`);
    }
    return value;
  };

  const partialOf = schema["x-partial-of"];
  const expanded =
    partialOf !== undefined && components.schemas.has(refName(partialOf))
      ? Object.fromEntries(
          objectProperties(refName(partialOf), components).map((property) => [property.key, property.schema]),
        )
      : undefined;
  const properties = expanded ?? schema.properties;
  const minimum = bound("minimum", "x-minimum-ref");
  const maximum = bound("maximum", "x-maximum-ref");

  return {
    ...schema,
    ...(expanded === undefined ? {} : { type: "object" }),
    ...(minimum === undefined ? {} : { minimum }),
    ...(maximum === undefined ? {} : { maximum }),
    ...(properties === undefined
      ? {}
      : {
          properties: Object.fromEntries(
            Object.entries(properties).map(([key, inner]) => [key, map(inner, `properties.${key}`)]),
          ),
        }),
    ...(schema.items === undefined ? {} : { items: map(schema.items, "items") }),
    ...Object.fromEntries(
      (["prefixItems", "allOf", "anyOf", "oneOf"] as const)
        .filter((keyword) => schema[keyword] !== undefined)
        .map((keyword) => [keyword, (schema[keyword] ?? []).map((item, index) => map(item, `${keyword}[${index}]`))]),
    ),
  };
}
