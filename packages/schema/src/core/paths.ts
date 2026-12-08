import type { ComponentIndex } from "./components.js";
import {
  type Content,
  HTTP_METHODS,
  type HeaderObject,
  type HeaderRef,
  type ModuleDefinition,
  type OperationObject,
  type ParameterObject,
  type ParameterRef,
  type PathItemObject,
  type Paths,
  type ResponseObject,
  type ResponseRef,
  type SchemaObject,
  refName,
} from "./openapi.js";
import { objectProperties } from "./shape.js";
import type { Property } from "./shapes.js";

/*
The schemas of paths are $refs to components, or small inline schemas; the helpers here map over each of them, both to
build the document (filling in keywords derived from extensions) and to validate it.
*/

/**
 * Rewrites a schema found in a path or shared component.
 *
 * @param schema The schema
 * @param path The schema's location in the document
 * @returns The rewritten schema
 */
type SchemaMapper = (schema: SchemaObject, path: string) => SchemaObject;

function isArraySchema(schema: SchemaObject, components: ComponentIndex): boolean {
  const seen = new Set<string>();
  let current: SchemaObject | undefined = schema;
  while (current?.$ref !== undefined && !seen.has(current.$ref)) {
    seen.add(current.$ref);
    current = components.schemas.get(refName(current.$ref));
  }
  const type = current?.type;
  return typeof type === "object" ? type.includes("array") : type === "array";
}

function queryParameter(property: Property, components: ComponentIndex): ParameterObject {
  const { description, deprecated, ...schema } = property.schema;
  return {
    name: property.key,
    in: "query",
    ...(description === undefined ? {} : { description }),
    ...(property.optional ? {} : { required: true }),
    ...(deprecated === undefined ? {} : { deprecated }),
    ...(schema["x-empty-value"] === true ? { allowEmptyValue: true } : {}),
    ...(isArraySchema(schema, components) ? ({ style: "form", explode: false } as const) : {}),
    schema,
  };
}

function expandQuery(operation: OperationObject, components: ComponentIndex): OperationObject {
  const query = operation["x-query"];
  // N.b. A reference to a missing component is reported when the document is validated
  if (query === undefined || !components.schemas.has(refName(query))) {
    return operation;
  }
  const expanded = objectProperties(refName(query), components).map((property) => queryParameter(property, components));
  return { ...operation, parameters: [...(operation.parameters ?? []), ...expanded] };
}

function mapContent(content: Content, path: string, map: SchemaMapper): Content {
  const media = content["application/json"];
  return {
    ...content,
    "application/json": { ...media, schema: map(media.schema, `${path}.content["application/json"].schema`) },
  };
}

function mapParameters(
  parameters: readonly (ParameterObject | ParameterRef)[] | undefined,
  path: string,
  map: SchemaMapper,
): { parameters?: (ParameterObject | ParameterRef)[] } {
  if (parameters === undefined) {
    return {};
  }
  return {
    parameters: parameters.map((parameter, index) =>
      "schema" in parameter
        ? { ...parameter, schema: map(parameter.schema, `${path}.parameters[${index}].schema`) }
        : parameter,
    ),
  };
}

/**
 * Maps over the schema of a parameter.
 *
 * @param parameter A parameter, or a reference to one
 * @param path The parameter's location in the document
 * @param map Rewrites the schema
 * @returns The parameter with its schema rewritten
 */
export function mapParameter<T extends ParameterObject | ParameterRef>(
  parameter: T,
  path: string,
  map: SchemaMapper,
): T {
  return "schema" in parameter ? { ...parameter, schema: map(parameter.schema, `${path}.schema`) } : parameter;
}

/**
 * Maps over the schema of a header.
 *
 * @param header A header, or a reference to one
 * @param path The header's location in the document
 * @param map Rewrites the schema
 * @returns The header with its schema rewritten
 */
export function mapHeader<T extends HeaderObject | HeaderRef>(header: T, path: string, map: SchemaMapper): T {
  return "schema" in header ? { ...header, schema: map(header.schema, `${path}.schema`) } : header;
}

/**
 * Maps over the schemas of a response's headers and content.
 *
 * @param response A response, or a reference to one
 * @param path The response's location in the document
 * @param map Rewrites each schema
 * @returns The response with its schemas rewritten
 */
export function mapResponse<T extends ResponseObject | ResponseRef>(response: T, path: string, map: SchemaMapper): T {
  if ("$ref" in response) {
    return response;
  }
  return {
    ...response,
    ...(response.headers === undefined
      ? {}
      : {
          headers: Object.fromEntries(
            Object.entries(response.headers).map(([name, header]) => [
              name,
              mapHeader(header, `${path}.headers["${name}"]`, map),
            ]),
          ),
        }),
    ...(response.content === undefined ? {} : { content: mapContent(response.content, path, map) }),
  };
}

/**
 * Maps over the schemas of an operation's parameters, request body, and responses.
 *
 * @param operation An operation
 * @param path The operation's location in the document
 * @param map Rewrites each schema
 * @returns The operation with its schemas rewritten
 */
export function mapOperation(operation: OperationObject, path: string, map: SchemaMapper): OperationObject {
  const { requestBody } = operation;
  return {
    ...operation,
    ...mapParameters(operation.parameters, path, map),
    ...(requestBody === undefined
      ? {}
      : { requestBody: { ...requestBody, content: mapContent(requestBody.content, `${path}.requestBody`, map) } }),
    responses: Object.fromEntries(
      Object.entries(operation.responses).map(([status, response]) => [
        status,
        mapResponse(response, `${path}.responses["${status}"]`, map),
      ]),
    ),
  };
}

/**
 * Maps over the schemas of a path's parameters and operations.
 *
 * @param item A path item
 * @param path The path item's location in the document
 * @param map Rewrites each schema
 * @returns The path item with its schemas rewritten
 */
export function mapPathItem(item: PathItemObject, path: string, map: SchemaMapper): PathItemObject {
  const operations: Partial<Record<(typeof HTTP_METHODS)[number], OperationObject>> = {};
  for (const method of HTTP_METHODS) {
    const operation = item[method];
    if (operation !== undefined) {
      operations[method] = mapOperation(operation, `${path}.${method}`, map);
    }
  }
  return { ...item, ...mapParameters(item.parameters, path, map), ...operations };
}

/**
 * Combines the paths of a revision's modules: each path is tagged with its module (`x-module`), and the query
 * parameters of each operation with an `x-query` are added to its `parameters`.
 *
 * @param modules The revision's modules, keyed by name
 * @param components The document's components, with their schemas already resolved
 * @param map Fills in keywords derived from extensions in each schema of the paths
 * @param problems Paths defined more than once are added to this list
 * @returns The paths
 */
export function buildPaths(
  modules: Readonly<Record<string, ModuleDefinition>>,
  components: ComponentIndex,
  map: SchemaMapper,
  problems: string[],
): Paths {
  const paths: Record<string, PathItemObject> = {};
  for (const [moduleName, module] of Object.entries(modules)) {
    for (const [path, item] of Object.entries(module.paths ?? {})) {
      if (Object.hasOwn(paths, path)) {
        problems.push(`The path ${path} is defined more than once`);
      }
      const operations: Partial<Record<(typeof HTTP_METHODS)[number], OperationObject>> = {};
      for (const method of HTTP_METHODS) {
        const operation = item[method];
        if (operation !== undefined) {
          operations[method] = expandQuery(operation, components);
        }
      }
      paths[path] = mapPathItem({ ...item, ...operations, "x-module": moduleName }, `paths["${path}"]`, map);
    }
  }
  return paths;
}
