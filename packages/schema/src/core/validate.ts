import {
  ANNOTATION_KEYS,
  type ComponentIndex,
  indexComponents,
  isAlias,
  isNullSchema,
  validationKeys,
} from "./components.js";
import { dependencyGraph, findCycle } from "./graph.js";
import { CONSTANT_REF_PREFIX, type OpenApiDocument, SCHEMA_REF_PREFIX, type SchemaObject, refName } from "./openapi.js";
import { isObjectComponent, objectProperties, shapeOf } from "./shape.js";
import type { Shape } from "./shapes.js";
import checkPaths from "./validate-paths.js";

/** The keywords each shape is described by; any other keyword (besides annotations) would be ignored by generators. */
const SHAPE_KEYS: Readonly<Record<Shape["kind"], readonly string[]>> = {
  $ref: ["$ref"],
  allOf: ["allOf", "x-messages"],
  anyOf: ["anyOf", "discriminator", "x-messages"],
  array: ["type", "items"],
  boolean: ["type", "x-empty-value"],
  const: ["const", "type"],
  date: ["x-js-type", "type", "format"],
  enum: ["enum", "type"],
  not: ["not"],
  nullable: [],
  number: ["$ref", "type", "minimum", "maximum", "x-minimum-ref", "x-maximum-ref"],
  object: ["type", "properties", "required", "allOf"],
  oneOf: ["oneOf", "discriminator", "x-messages"],
  partial: ["x-partial-of", "type", "properties"],
  string: ["type", "format", "x-trim", "x-brand"],
  tuple: ["type", "prefixItems", "items", "minItems", "uniqueItems", "x-messages"],
};

/** Annotations only allowed on a component's top-level schema. */
const COMPONENT_KEYS = new Set(["x-inline", "x-module", "x-type-guard"]);

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/v;

/** The minimum number of options of a union, or schemas of an intersection. */
const MIN_OPTIONS = 2;

interface Context {
  readonly components: ComponentIndex;
  readonly messages: Readonly<Record<string, string>>;
  readonly problems: string[];
}

function checkRef(ref: string, prefix: string, path: string, context: Context): boolean {
  const name = refName(ref);
  const exists =
    ref === `${prefix}${name}` &&
    (prefix === SCHEMA_REF_PREFIX ? context.components.schemas.has(name) : context.components.constants.has(name));
  if (!exists) {
    context.problems.push(`${path} references ${ref}, which doesn't exist`);
  }
  return exists;
}

function checkMessages(schema: SchemaObject, path: string, context: Context): void {
  for (const [keyword, message] of Object.entries(schema["x-messages"] ?? {})) {
    if (!Object.hasOwn(schema, keyword)) {
      context.problems.push(`${path} has a message for ${keyword}, which it doesn't use`);
    }
    if (!Object.hasOwn(context.messages, message)) {
      context.problems.push(`${path} uses the message "${message}", which isn't in components["x-messages"]`);
    }
  }
}

function discriminatorValue(
  option: SchemaObject,
  propertyName: string,
  context: Context,
): boolean | number | string | undefined {
  if (option.$ref !== undefined) {
    const name = refName(option.$ref);
    const property = isObjectComponent(name, context.components)
      ? objectProperties(name, context.components).find((candidate) => candidate.key === propertyName)
      : undefined;
    return property?.optional === false ? property.schema.const : undefined;
  }
  return option.type === "object" && option.required?.includes(propertyName) === true
    ? option.properties?.[propertyName]?.const
    : undefined;
}

function checkMapping(
  mapping: Readonly<Record<string, string>>,
  options: readonly { readonly ref: string | undefined; readonly value: boolean | number | string | undefined }[],
  path: string,
  context: Context,
): void {
  for (const [index, { ref, value }] of options.entries()) {
    if (ref === undefined) {
      context.problems.push(`${path} has a discriminator mapping, so option ${index} needs to be a $ref`);
    } else if (value !== undefined && mapping[String(value)] !== ref) {
      context.problems.push(`${path} needs a discriminator mapping of "${String(value)}" to ${ref}`);
    }
  }
  const values = new Set(options.map(({ value }) => String(value)));
  for (const key of Object.keys(mapping)) {
    if (!values.has(key)) {
      context.problems.push(`${path} has a discriminator mapping of "${key}", which none of its options have`);
    }
  }
}

function checkUnion(schema: SchemaObject, options: readonly SchemaObject[], path: string, context: Context): void {
  if (options.length < MIN_OPTIONS) {
    context.problems.push(`${path} needs at least two options`);
  }
  const propertyName = schema.discriminator?.propertyName;
  if (propertyName === undefined) {
    return;
  }
  const values = options.map((option, index) => {
    const value = discriminatorValue(option, propertyName, context);
    if (value === undefined) {
      context.problems.push(`${path} option ${index} needs a required "${propertyName}" property with a const value`);
    }
    return { ref: option.$ref, value };
  });
  const defined = values.filter(({ value }) => value !== undefined);
  if (new Set(defined.map(({ value }) => value)).size !== defined.length) {
    context.problems.push(`${path} has options with the same "${propertyName}" value`);
  }
  const mapping = schema.discriminator?.mapping;
  if (mapping !== undefined) {
    checkMapping(mapping, values, path, context);
  }
}

function checkTuple(schema: SchemaObject, prefixItems: readonly SchemaObject[], path: string, context: Context): void {
  if (schema.minItems !== prefixItems.length) {
    context.problems.push(`${path} needs a minItems of ${prefixItems.length}, so each of its prefixItems is required`);
  }
  const items = [...prefixItems, ...(schema.items === undefined ? [] : [schema.items])];
  const labelled = items.filter((item) => item.title !== undefined).length;
  if (labelled !== 0 && labelled !== items.length) {
    context.problems.push(`${path} needs a title for all of its items, or none of them`);
  }
}

function checkObject(schema: SchemaObject, path: string, context: Context): void {
  const properties = Object.keys(schema.properties ?? {});
  for (const key of schema.required ?? []) {
    if (!properties.includes(key)) {
      context.problems.push(`${path} requires "${key}", which isn't one of its properties`);
    }
  }
  if (new Set(schema.required).size !== (schema.required ?? []).length) {
    context.problems.push(`${path} lists a required property more than once`);
  }
}

// oxlint-disable-next-line complexity, max-statements -- Each keyword has its own checks
function checkSchema(schema: SchemaObject, path: string, topLevel: boolean, context: Context): void {
  const { problems } = context;
  for (const key of Object.keys(schema)) {
    if (COMPONENT_KEYS.has(key) && !topLevel) {
      problems.push(`${path} has ${key}, which is only allowed for a component`);
    }
  }
  if (schema.$ref !== undefined && !checkRef(schema.$ref, SCHEMA_REF_PREFIX, path, context)) {
    return;
  }
  if (schema["x-partial-of"] !== undefined) {
    if (!checkRef(schema["x-partial-of"], SCHEMA_REF_PREFIX, path, context)) {
      return;
    }
    if (!isObjectComponent(refName(schema["x-partial-of"]), context.components)) {
      problems.push(`${path} is a partial of ${schema["x-partial-of"]}, which isn't an object`);
    }
  }
  for (const key of ["x-minimum-ref", "x-maximum-ref"] as const) {
    const ref = schema[key];
    if (
      ref !== undefined &&
      checkRef(ref, CONSTANT_REF_PREFIX, path, context) &&
      typeof context.components.constants.get(refName(ref))?.const !== "number"
    ) {
      problems.push(`${path} has a ${key} naming a constant that isn't a number`);
    }
  }

  let shape: Shape;
  try {
    shape = shapeOf(schema, context.components);
  } catch {
    problems.push(`${path} uses keywords in a combination that isn't supported`);
    return;
  }

  if (shape.kind === "nullable" && typeof schema.type === "object") {
    if (schema.enum !== undefined && !schema.enum.includes(null)) {
      problems.push(`${path} has a type including "null", so its enum needs to include null`);
    }
    checkSchema(shape.schema, path, false, context);
    return;
  }
  {
    const allowed = new Set(
      shape.kind === "nullable" ? ["anyOf", "discriminator", "oneOf", "x-messages"] : SHAPE_KEYS[shape.kind],
    );
    for (const key of validationKeys(schema)) {
      if (!allowed.has(key)) {
        problems.push(
          `${path} has ${key}, which isn't supported for a schema with ${shape.kind === "$ref" ? "$ref" : `a shape of ${shape.kind}`}`,
        );
      }
    }
  }

  switch (shape.kind) {
    case "number":
      if (shape.base !== undefined) {
        const base = context.components.schemas.get(shape.base);
        if (base !== undefined && shapeOf(base, context.components).kind !== "number") {
          problems.push(`${path} has number keywords next to $ref, but ${shape.base} isn't a number`);
        }
      }
      break;
    case "string":
      if (shape.brand && !topLevel) {
        problems.push(`${path} has x-brand, which is only allowed for a component's top-level schema`);
      }
      break;
    case "not":
      if (Object.keys(schema.not ?? {}).length > 0) {
        problems.push(`${path} has a not other than {}, which isn't supported`);
      }
      break;
    case "enum":
      if (schema.type !== "string") {
        problems.push(`${path} has an enum, which needs a type of "string"`);
      }
      break;
    case "date":
      if (schema.type !== "string" || schema.format !== "date-time") {
        problems.push(`${path} has an x-js-type of Date, which needs a type of "string" and a format of "date-time"`);
      }
      break;
    case "tuple":
      checkTuple(schema, schema.prefixItems ?? [], path, context);
      break;
    case "object":
      if (schema.allOf === undefined) {
        checkObject(schema, path, context);
      }
      for (const parent of shape.extends) {
        if (context.components.schemas.get(parent)?.["x-inline"] === true) {
          problems.push(`${path} extends ${parent}, which can't be extended since it has x-inline`);
        }
      }
      break;
    case "anyOf":
    case "oneOf":
      checkUnion(schema, shape.schemas, path, context);
      break;
    case "allOf":
      if (shape.schemas.length < MIN_OPTIONS) {
        problems.push(`${path} needs at least two schemas, unless it's an object extending another`);
      }
      break;
    default:
      break;
  }
  checkMessages(schema, path, context);

  const join = (key: string): string => `${path}.${key}`;
  for (const [key, property] of Object.entries(schema.properties ?? {})) {
    if (shape.kind !== "partial") {
      checkSchema(property, join(`properties.${key}`), false, context);
    }
  }
  if (schema.items !== undefined) {
    checkSchema(schema.items, join("items"), false, context);
  }
  for (const keyword of ["prefixItems", "allOf", "anyOf", "oneOf"] as const) {
    for (const [index, inner] of (schema[keyword] ?? []).entries()) {
      // N.b. A `null` option of a union isn't supported anywhere else, so it isn't checked as a schema of its own
      if (!((keyword === "anyOf" || keyword === "oneOf") && isNullSchema(inner))) {
        checkSchema(inner, join(`${keyword}[${index}]`), false, context);
      }
    }
  }
}

/**
 * Checks that an OpenAPI document can be generated: components are uniquely and validly named, schemas only use
 * supported keywords, references and messages exist, components don't depend on each other in a cycle, and paths are
 * well-formed.
 *
 * @param document A built OpenAPI document
 * @returns A list of problems; empty if the document is valid
 */
export default function validateDocument(document: OpenApiDocument): string[] {
  const problems: string[] = [];
  const components = indexComponents(document);
  const context: Context = { components, messages: document.components["x-messages"] ?? {}, problems };

  for (const [name, constant] of components.constants) {
    if (components.schemas.has(name)) {
      problems.push(`${name} is defined more than once`);
    }
    if (!IDENTIFIER.test(name)) {
      problems.push(`${name} isn't a valid name for a constant`);
    }
    if (constant["x-module"] === undefined) {
      problems.push(`${name} isn't part of a module`);
    }
    for (const key of Object.keys(constant)) {
      if (!ANNOTATION_KEYS.has(key) && key !== "const" && key !== "x-type-ref") {
        problems.push(`${name} has ${key}, which isn't supported for a constant`);
      }
    }
    if (typeof constant.const !== "number" && typeof constant.const !== "string") {
      problems.push(`${name} needs a const value that's a number or string`);
    }
    const typeRef = constant["x-type-ref"];
    if (typeRef !== undefined) {
      checkRef(typeRef, SCHEMA_REF_PREFIX, name, context);
    }
  }

  for (const [name, schema] of components.schemas) {
    if (!IDENTIFIER.test(name)) {
      problems.push(`${name} isn't a valid name for a schema`);
    }
    if (schema["x-module"] === undefined) {
      problems.push(`${name} isn't part of a module`);
    }
    if (schema["x-inline"] === true && schema["x-type-guard"] === true) {
      problems.push(`${name} has x-type-guard, but isn't exported since it has x-inline`);
    }
    if (isAlias(schema) && schema["x-type-guard"] === true) {
      problems.push(`${name} has x-type-guard, but is an alias`);
    }
    checkSchema(schema, name, true, context);
  }
  checkPaths(document, components, problems, (schema, path) => {
    checkSchema(schema, path, false, context);
  });

  if (problems.length > 0) {
    return problems;
  }

  const graph = dependencyGraph(components);
  const componentCycle = findCycle(graph);
  if (componentCycle !== undefined) {
    problems.push(`Components depend on each other in a cycle: ${componentCycle.join(" -> ")}`);
  }

  const moduleOf = (name: string): string =>
    (components.schemas.get(name) ?? components.constants.get(name))?.["x-module"] ?? "";
  const moduleGraph = new Map<string, Set<string>>();
  for (const [name, dependencies] of graph) {
    const module = moduleOf(name);
    const moduleDependencies = moduleGraph.get(module) ?? new Set();
    moduleGraph.set(module, moduleDependencies);
    for (const dependency of dependencies) {
      if (moduleOf(dependency) !== module) {
        moduleDependencies.add(moduleOf(dependency));
      }
    }
  }
  const moduleCycle = findCycle(moduleGraph);
  if (moduleCycle !== undefined) {
    problems.push(`Modules depend on each other in a cycle: ${moduleCycle.join(" -> ")}`);
  }

  return problems;
}
