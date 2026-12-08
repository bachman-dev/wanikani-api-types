import type { ComponentIndex } from "./components.js";
import {
  HEADER_REF_PREFIX,
  HTTP_METHODS,
  type OpenApiDocument,
  type OperationObject,
  PARAMETER_REF_PREFIX,
  type ParameterObject,
  type ParameterRef,
  type PathItemObject,
  RESPONSE_REF_PREFIX,
  SCHEMA_REF_PREFIX,
  type SchemaObject,
  type SecurityRequirement,
  refName,
} from "./openapi.js";
import { mapHeader, mapParameter, mapPathItem, mapResponse } from "./paths.js";
import { isObjectComponent } from "./shape.js";

/**
 * Checks a schema found in a path or shared component.
 *
 * @param schema The schema
 * @param path The schema's location in the document
 */
type SchemaChecker = (schema: SchemaObject, path: string) => void;

interface PathContext {
  readonly document: OpenApiDocument;
  readonly components: ComponentIndex;
  readonly problems: string[];
  readonly tags: ReadonlySet<string>;
  readonly operationIds: Set<string>;
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/v;
const PATH_TEMPLATE = /\{(?<name>[^\{\}]+)\}/gv;
const SUCCESS_STATUS = /^2\d\d$/v;

function checkComponentRef(ref: string, prefix: string, path: string, context: PathContext): boolean {
  const { components } = context.document;
  const tables: Readonly<Record<string, object | undefined>> = {
    [HEADER_REF_PREFIX]: components.headers,
    [PARAMETER_REF_PREFIX]: components.parameters,
    [RESPONSE_REF_PREFIX]: components.responses,
    [SCHEMA_REF_PREFIX]: components.schemas,
  };
  const name = refName(ref);
  const names = tables[prefix];
  const exists = ref === `${prefix}${name}` && names !== undefined && Object.hasOwn(names, name);
  if (!exists) {
    context.problems.push(`${path} references ${ref}, which doesn't exist`);
  }
  return exists;
}

function checkParameter(parameter: ParameterObject, path: string, context: PathContext): void {
  if (parameter.in === "path" && parameter.required !== true) {
    context.problems.push(`${path} is a path parameter, so it needs to be required`);
  }
  if (parameter.allowEmptyValue === true && parameter.in !== "query") {
    context.problems.push(`${path} has allowEmptyValue, which is only allowed for a query parameter`);
  }
}

function resolveParameters(
  parameters: readonly (ParameterObject | ParameterRef)[] | undefined,
  path: string,
  context: PathContext,
): ParameterObject[] {
  const resolved: ParameterObject[] = [];
  const seen = new Set<string>();
  for (const [index, parameter] of (parameters ?? []).entries()) {
    const location = `${path}.parameters[${index}]`;
    let object: ParameterObject | undefined;
    if ("$ref" in parameter) {
      object = checkComponentRef(parameter.$ref, PARAMETER_REF_PREFIX, location, context)
        ? context.document.components.parameters?.[refName(parameter.$ref)]
        : undefined;
    } else {
      object = parameter;
      checkParameter(parameter, location, context);
    }
    if (object !== undefined) {
      const key = `${object.in} parameter "${object.name}"`;
      if (seen.has(key)) {
        context.problems.push(`${path} has the ${key} more than once`);
      }
      seen.add(key);
      resolved.push(object);
    }
  }
  return resolved;
}

function checkSecurity(
  requirements: readonly SecurityRequirement[] | undefined,
  path: string,
  context: PathContext,
): void {
  for (const requirement of requirements ?? []) {
    for (const name of Object.keys(requirement)) {
      if (!Object.hasOwn(context.document.components.securitySchemes ?? {}, name)) {
        context.problems.push(`${path} requires the security scheme ${name}, which doesn't exist`);
      }
    }
  }
}

function checkResponseRefs(operation: OperationObject, path: string, context: PathContext): void {
  for (const [status, response] of Object.entries(operation.responses)) {
    const location = `${path}.responses["${status}"]`;
    if ("$ref" in response) {
      checkComponentRef(response.$ref, RESPONSE_REF_PREFIX, location, context);
    } else {
      for (const [name, header] of Object.entries(response.headers ?? {})) {
        if ("$ref" in header) {
          checkComponentRef(header.$ref, HEADER_REF_PREFIX, `${location}.headers["${name}"]`, context);
        }
      }
    }
  }
  if (!Object.keys(operation.responses).some((status) => SUCCESS_STATUS.test(status))) {
    context.problems.push(`${path} needs a successful (2XX) response`);
  }
}

/** What an operation shares with the other operations of its path. */
interface Route {
  /** The names of the path's parameters, e.g. `id` in `/subjects/{id}`. */
  readonly templates: readonly string[];

  /** The parameters of the path item, shared by each operation. */
  readonly inherited: readonly ParameterObject[];
}

function checkOperation(operation: OperationObject, route: Route, path: string, context: PathContext): void {
  const { inherited, templates } = route;
  const { operationId, tags, "x-query": query } = operation;
  if (context.operationIds.has(operationId)) {
    context.problems.push(`${path} has the operationId ${operationId}, which is used more than once`);
  }
  context.operationIds.add(operationId);
  if (!IDENTIFIER.test(operationId)) {
    context.problems.push(`${path} has the operationId ${operationId}, which isn't a valid name`);
  }
  for (const tag of tags ?? []) {
    if (!context.tags.has(tag)) {
      context.problems.push(`${path} has the tag ${tag}, which isn't in the document's tags`);
    }
  }
  checkSecurity(operation.security, path, context);
  if (
    query !== undefined &&
    checkComponentRef(query, SCHEMA_REF_PREFIX, path, context) &&
    !isObjectComponent(refName(query), context.components)
  ) {
    context.problems.push(`${path} has an x-query of ${query}, which isn't an object`);
  }

  const own = resolveParameters(operation.parameters, path, context);
  const pathParameters = new Set(
    [...inherited, ...own].filter((parameter) => parameter.in === "path").map((parameter) => parameter.name),
  );
  for (const name of templates) {
    if (!pathParameters.has(name)) {
      context.problems.push(`${path} needs a path parameter named ${name}`);
    }
  }
  for (const name of pathParameters) {
    if (!templates.includes(name)) {
      context.problems.push(`${path} has a path parameter named ${name}, which isn't in its path`);
    }
  }
  checkResponseRefs(operation, path, context);
}

function checkPathItem(route: string, item: PathItemObject, context: PathContext): void {
  const path = `paths["${route}"]`;
  if (!route.startsWith("/")) {
    context.problems.push(`${path} needs to start with /`);
  }
  if (item["x-module"] === undefined) {
    context.problems.push(`${path} isn't part of a module`);
  }
  const templates = [...route.matchAll(PATH_TEMPLATE)].map((match) => match.groups?.name ?? "");
  const inherited = resolveParameters(item.parameters, path, context);
  const methods = HTTP_METHODS.filter((method) => item[method] !== undefined);
  if (methods.length === 0) {
    context.problems.push(`${path} needs at least one operation`);
  }
  for (const method of methods) {
    const operation = item[method];
    if (operation !== undefined) {
      checkOperation(operation, { templates, inherited }, `${path}.${method}`, context);
    }
  }
}

/**
 * Checks a document's paths, and the components shared by them: references exist, operations are uniquely named and
 * tagged with defined tags, path parameters match their path, and schemas only use supported keywords.
 *
 * @param document A built OpenAPI document
 * @param components The document's components
 * @param problems Problems found are added to this list
 * @param checkSchema Checks each schema of the paths and shared components
 */
export default function checkPaths(
  document: OpenApiDocument,
  components: ComponentIndex,
  problems: string[],
  checkSchema: SchemaChecker,
): void {
  const tagNames = (document.tags ?? []).map((tag) => tag.name);
  if (new Set(tagNames).size !== tagNames.length) {
    problems.push("The document lists a tag more than once");
  }
  const context: PathContext = { document, components, problems, tags: new Set(tagNames), operationIds: new Set() };
  const visit = (schema: SchemaObject, path: string): SchemaObject => {
    checkSchema(schema, path);
    return schema;
  };

  checkSecurity(document.security, "The document", context);
  for (const [name, parameter] of Object.entries(document.components.parameters ?? {})) {
    checkParameter(parameter, `components.parameters.${name}`, context);
    mapParameter(parameter, `components.parameters.${name}`, visit);
  }
  for (const [name, header] of Object.entries(document.components.headers ?? {})) {
    mapHeader(header, `components.headers.${name}`, visit);
  }
  for (const [name, response] of Object.entries(document.components.responses ?? {})) {
    for (const [headerName, header] of Object.entries(response.headers ?? {})) {
      if ("$ref" in header) {
        checkComponentRef(
          header.$ref,
          HEADER_REF_PREFIX,
          `components.responses.${name}.headers["${headerName}"]`,
          context,
        );
      }
    }
    mapResponse(response, `components.responses.${name}`, visit);
  }
  for (const [route, item] of Object.entries(document.paths ?? {})) {
    checkPathItem(route, item, context);
    mapPathItem(item, `paths["${route}"]`, visit);
  }
}
