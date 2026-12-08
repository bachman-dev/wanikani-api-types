import {
  ANNOTATION_KEYS,
  type ComponentIndex,
  isNullSchema,
  resolveAlias,
  schemaComponent,
  validationKeys,
} from "./components.js";
import { type SchemaObject, refName } from "./openapi.js";
import type { Bound, NumberShape, ObjectShape, Property, Shape, TupleItem, TupleShape, UnionShape } from "./shapes.js";

/** The checks a number schema applies. */
interface NumberChecks {
  integer: boolean;
  minimum?: Bound;
  maximum?: Bound;
}

/** The minimum number of options of a union. */
const MIN_UNION_OPTIONS = 2;

function bound(value: number | undefined, ref: string | undefined): Bound | undefined {
  if (value === undefined) {
    return undefined;
  }
  return ref === undefined ? { value } : { value, constant: refName(ref) };
}

function numberShape(schema: SchemaObject, base?: string): NumberShape {
  const minimum = bound(schema.minimum, schema["x-minimum-ref"]);
  const maximum = bound(schema.maximum, schema["x-maximum-ref"]);
  return {
    kind: "number",
    integer: schema.type === "integer",
    ...(base === undefined ? {} : { base }),
    ...(minimum === undefined ? {} : { minimum }),
    ...(maximum === undefined ? {} : { maximum }),
  };
}

function propertiesOf(schema: SchemaObject, allOptional = false): Property[] {
  const required = new Set(allOptional ? [] : schema.required);
  return Object.entries(schema.properties ?? {}).map(([key, property]) => {
    return { key, schema: property, optional: !required.has(key) };
  });
}

function isPlainObject(schema: SchemaObject): boolean {
  return schema.type === "object" && schema["x-partial-of"] === undefined && schema.$ref === undefined;
}

function withoutAnnotations(schema: SchemaObject): Record<string, unknown> {
  return Object.fromEntries(Object.entries(schema).filter(([key]) => !ANNOTATION_KEYS.has(key)));
}

/*
An `allOf` makes an object extending others when it has no other validation keys, and its schemas are references to
objects, optionally followed by one object schema with the object's own properties.
*/
function objectExtension(schema: SchemaObject, components: ComponentIndex): ObjectShape | undefined {
  const allOf = schema.allOf ?? [];
  const last = allOf.at(-1);
  if (last === undefined || validationKeys(schema).length !== 1) {
    return undefined;
  }
  const own = isPlainObject(last) ? last : undefined;
  const parents = own === undefined ? allOf : allOf.slice(0, -1);
  if (parents.length === 0) {
    return undefined;
  }
  const names: string[] = [];
  for (const parent of parents) {
    if (
      parent.$ref === undefined ||
      validationKeys(parent).length !== 1 ||
      !components.schemas.has(refName(parent.$ref))
    ) {
      return undefined;
    }
    const name = resolveAlias(refName(parent.$ref), components);
    const target = schemaComponent(name, components);
    const isObject =
      target["x-partial-of"] !== undefined ||
      isPlainObject(target) ||
      (target.allOf !== undefined && target !== schema && objectExtension(target, components) !== undefined);
    if (!isObject) {
      return undefined;
    }
    names.push(name);
  }
  return { kind: "object", extends: names, properties: own === undefined ? [] : propertiesOf(own) };
}

function unionShape(schema: SchemaObject, keyword: "anyOf" | "oneOf", options: readonly SchemaObject[]): Shape {
  const nonNull = options.filter((option) => !isNullSchema(option));
  if (nonNull.length < options.length) {
    const [only] = nonNull;
    if (nonNull.length < MIN_UNION_OPTIONS && only !== undefined) {
      return { kind: "nullable", schema: only };
    }
    // N.b. The custom message and discriminator apply to the options other than `null`
    return { kind: "nullable", schema: { ...withoutAnnotations(schema), [keyword]: nonNull } };
  }
  const message = schema["x-messages"]?.[keyword];
  const discriminator = schema.discriminator?.propertyName;
  const shape: UnionShape = {
    kind: keyword,
    schemas: options,
    ...(discriminator === undefined ? {} : { discriminator }),
    ...(message === undefined ? {} : { message }),
  };
  return shape;
}

function tupleItem(schema: SchemaObject): TupleItem {
  return schema.title === undefined ? { schema } : { label: schema.title, schema };
}

function tupleShape(schema: SchemaObject, prefixItems: readonly SchemaObject[]): TupleShape {
  const message = schema["x-messages"]?.uniqueItems;
  return {
    kind: "tuple",
    prefixItems: prefixItems.map((inner) => tupleItem(inner)),
    ...(schema.items === undefined ? {} : { items: tupleItem(schema.items) }),
    ...(schema.uniqueItems === true ? { unique: message === undefined ? {} : { message } } : {}),
  };
}

function typeShape(schema: SchemaObject): Shape | undefined {
  switch (schema.type) {
    case "string":
      return {
        kind: "string",
        ...(schema.format === undefined ? {} : { format: schema.format }),
        trim: schema["x-trim"] === true,
        brand: schema["x-brand"] === true,
      };
    case "integer":
    case "number":
      return numberShape(schema);
    case "boolean":
      return { kind: "boolean" };
    case "array":
      if (schema.prefixItems !== undefined) {
        return tupleShape(schema, schema.prefixItems);
      }
      return schema.items === undefined ? undefined : { kind: "array", items: schema.items };
    case "object":
      return { kind: "object", extends: [], properties: propertiesOf(schema) };
    default:
      return undefined;
  }
}

/**
 * Determines the shape of a schema object, i.e. what it describes.
 *
 * @param schema A schema object
 * @param components The document's components
 * @returns The schema's shape
 * @throws {Error} If the schema isn't supported
 */
// oxlint-disable-next-line complexity -- Each keyword is checked in order of precedence
export function shapeOf(schema: SchemaObject, components: ComponentIndex): Shape {
  const partialOf = schema["x-partial-of"];
  if (partialOf !== undefined) {
    return { kind: "partial", source: refName(partialOf), properties: propertiesOf(schema, true) };
  }
  if (schema.$ref !== undefined) {
    const name = refName(schema.$ref);
    if (validationKeys(schema).length > 1) {
      return numberShape(schema, name);
    }
    const resolved = resolveAlias(name, components);
    const target = schemaComponent(resolved, components);
    return { kind: "$ref", name: resolved, schema: target, inline: target["x-inline"] === true };
  }
  if (schema["x-js-type"] === "Date") {
    return { kind: "date" };
  }
  if (schema.not !== undefined) {
    return { kind: "not" };
  }
  if (schema.const !== undefined) {
    return { kind: "const", value: schema.const };
  }
  if (typeof schema.type === "object") {
    const [type] = schema.type;
    const inner: SchemaObject = { ...withoutAnnotations(schema), type };
    return {
      kind: "nullable",
      schema: schema.enum === undefined ? inner : { ...inner, enum: schema.enum.filter((value) => value !== null) },
    };
  }
  if (schema.oneOf !== undefined) {
    return unionShape(schema, "oneOf", schema.oneOf);
  }
  if (schema.anyOf !== undefined) {
    return unionShape(schema, "anyOf", schema.anyOf);
  }
  if (schema.allOf !== undefined) {
    const extension = objectExtension(schema, components);
    if (extension !== undefined) {
      return extension;
    }
    const message = schema["x-messages"]?.allOf;
    return { kind: "allOf", schemas: schema.allOf, ...(message === undefined ? {} : { message }) };
  }
  const [first, ...rest] = (schema.enum ?? []).filter((value) => value !== null);
  if (first !== undefined) {
    return { kind: "enum", values: [first, ...rest] };
  }
  const shape = typeShape(schema);
  if (shape === undefined) {
    throw new Error(`Unsupported schema: ${JSON.stringify(schema)}`);
  }
  return shape;
}

/**
 * Checks whether a schema component is an object, or an object with partial properties, which other objects can extend.
 *
 * @param name The component's name
 * @param components The document's components
 * @returns Whether the component is object-like
 */
export function isObjectComponent(name: string, components: ComponentIndex): boolean {
  if (!components.schemas.has(name)) {
    return false;
  }
  const { kind } = shapeOf(schemaComponent(resolveAlias(name, components), components), components);
  return kind === "object" || kind === "partial";
}

/**
 * Gets the shape of a number component.
 *
 * @param name The component's name
 * @param components The document's components
 * @returns The component's shape
 * @throws {Error} If the component isn't a number
 */
export function numberComponent(name: string, components: ComponentIndex): NumberShape {
  const shape = shapeOf(schemaComponent(name, components), components);
  if (shape.kind !== "number") {
    throw new Error(`${name} isn't a number, so it can't be extended by one`);
  }
  return shape;
}

/**
 * Determines all the checks a number schema applies, including those of the numbers it extends.
 *
 * @param shape A number shape
 * @param components The document's components
 * @returns The checks
 */
export function inheritedChecks(shape: NumberShape, components: ComponentIndex): NumberChecks {
  const inherited: NumberChecks =
    shape.base === undefined
      ? { integer: false }
      : inheritedChecks(numberComponent(shape.base, components), components);
  const checks: NumberChecks = { integer: inherited.integer || shape.integer };
  const minimum = shape.minimum ?? inherited.minimum;
  const maximum = shape.maximum ?? inherited.maximum;
  if (minimum !== undefined) {
    checks.minimum = minimum;
  }
  if (maximum !== undefined) {
    checks.maximum = maximum;
  }
  return checks;
}

/**
 * Determines which checks a number schema needs on top of those of the number it extends; e.g. a minimum of `0` isn't
 * repeated when the base already requires it, which would otherwise report the same issue twice.
 *
 * @param shape A number shape
 * @param components The document's components
 * @returns The checks to apply, in addition to those of the shape's base
 */
export function numberChecks(shape: NumberShape, components: ComponentIndex): NumberChecks {
  const base =
    shape.base === undefined
      ? { integer: false }
      : inheritedChecks(numberComponent(shape.base, components), components);
  const checks: NumberChecks = { integer: shape.integer && !base.integer };
  if (shape.minimum !== undefined && (base.minimum === undefined || shape.minimum.value > base.minimum.value)) {
    checks.minimum = shape.minimum;
  }
  if (shape.maximum !== undefined && (base.maximum === undefined || shape.maximum.value < base.maximum.value)) {
    checks.maximum = shape.maximum;
  }
  return checks;
}

/**
 * Lists the properties of an object-like schema component, including inherited ones, in the order they're generated.
 *
 * @param name An object or partial object component's name
 * @param components The document's components
 * @param seen Components already visited, guarding against cycles
 * @returns The properties; those of a partial object are all optional
 */
export function objectProperties(name: string, components: ComponentIndex, seen = new Set<string>()): Property[] {
  const resolved = resolveAlias(name, components);
  const schema = components.schemas.get(resolved);
  if (schema === undefined || seen.has(resolved)) {
    return [];
  }
  seen.add(resolved);
  const shape = shapeOf(schema, components);
  if (shape.kind === "partial") {
    return objectProperties(shape.source, components, seen).map((property) => {
      return { key: property.key, schema: property.schema, optional: true };
    });
  }
  if (shape.kind !== "object") {
    return [];
  }
  const properties = new Map<string, Property>();
  for (const parent of shape.extends) {
    for (const property of objectProperties(parent, components, new Set(seen))) {
      properties.set(property.key, property);
    }
  }
  for (const property of shape.properties) {
    properties.set(property.key, property);
  }
  return [...properties.values()];
}

export type { NumberChecks };
