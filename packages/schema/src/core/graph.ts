import type { ComponentIndex } from "./components.js";
import { CONSTANT_REF_PREFIX, SCHEMA_REF_PREFIX, type SchemaObject, refName } from "./openapi.js";

/** The kind of component a name refers to. */
type ReferenceKind = "constant" | "schema";

/**
 * Calls the visitor for each schema object nested in the given one, including itself, without following references.
 *
 * @param schema The schema object to walk
 * @param visit Called for each schema object, with its path relative to the given one
 * @param path The path of the given schema object
 */
export function walkSchema(schema: SchemaObject, visit: (schema: SchemaObject, path: string) => void, path = ""): void {
  visit(schema, path);
  const join = (key: string): string => (path === "" ? key : `${path}.${key}`);
  for (const [key, property] of Object.entries(schema.properties ?? {})) {
    walkSchema(property, visit, join(`properties.${key}`));
  }
  if (schema.items !== undefined) {
    walkSchema(schema.items, visit, join("items"));
  }
  for (const keyword of ["prefixItems", "allOf", "anyOf", "oneOf"] as const) {
    for (const [index, inner] of (schema[keyword] ?? []).entries()) {
      walkSchema(inner, visit, join(`${keyword}[${index}]`));
    }
  }
}

/**
 * Lists the components a schema object depends on: those it references, and those referenced by the inline components
 * it references, which are generated in its place.
 *
 * @param schema A schema object
 * @param components The document's components
 * @returns The names of the components, with their kind, in the order they're encountered
 */
export function referencesOf(schema: SchemaObject, components: ComponentIndex): Map<string, ReferenceKind> {
  const references = new Map<string, ReferenceKind>();
  const visited = new Set<SchemaObject>();
  const refs: string[] = [];
  const collect = (node: SchemaObject): void => {
    for (const ref of [node.$ref, node["x-partial-of"], node["x-minimum-ref"], node["x-maximum-ref"]]) {
      if (ref !== undefined) {
        refs.push(ref);
      }
    }
  };
  walkSchema(schema, collect);
  while (refs.length > 0) {
    const ref = refs.shift() ?? "";
    const name = refName(ref);
    const target = components.schemas.get(name);
    if (ref.startsWith(CONSTANT_REF_PREFIX)) {
      references.set(name, "constant");
    } else if (target?.["x-inline"] === true) {
      if (!visited.has(target)) {
        visited.add(target);
        walkSchema(target, collect);
      }
    } else if (ref.startsWith(SCHEMA_REF_PREFIX)) {
      references.set(name, "schema");
    }
  }
  return references;
}

/**
 * Lists the dependencies of each component of a document on other exported components, i.e. those it references or
 * whose schema is generated in its place.
 *
 * @param components The document's components
 * @returns Each component's dependencies
 */
export function dependencyGraph(components: ComponentIndex): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  for (const [name, constant] of components.constants) {
    const typeRef = constant["x-type-ref"];
    graph.set(name, new Set(typeRef === undefined ? [] : referencesOf({ $ref: typeRef }, components).keys()));
  }
  for (const [name, schema] of components.schemas) {
    graph.set(name, new Set(referencesOf(schema, components).keys()));
  }
  return graph;
}

/**
 * Finds a cycle in a dependency graph.
 *
 * @param graph Each node's dependencies; dependencies without an entry of their own have none
 * @returns The nodes of the first cycle found, starting and ending with the same node, or `undefined` if there's none
 */
export function findCycle(graph: ReadonlyMap<string, ReadonlySet<string>>): string[] | undefined {
  const visiting: string[] = [];
  const visited = new Set<string>();
  const visit = (node: string): string[] | undefined => {
    const index = visiting.indexOf(node);
    if (index !== -1) {
      return [...visiting.slice(index), node];
    }
    if (visited.has(node)) {
      return undefined;
    }
    visiting.push(node);
    for (const next of graph.get(node) ?? []) {
      const cycle = visit(next);
      if (cycle !== undefined) {
        return cycle;
      }
    }
    visiting.pop();
    visited.add(node);
    return undefined;
  };
  for (const node of graph.keys()) {
    const cycle = visit(node);
    if (cycle !== undefined) {
      return cycle;
    }
  }
  return undefined;
}

/**
 * Sorts nodes so each comes after its dependencies, otherwise keeping their order.
 *
 * @param nodes The nodes, in their preferred order
 * @param graph Each node's dependencies; dependencies that aren't among the nodes are ignored
 * @returns The sorted nodes
 * @throws {Error} If the nodes depend on each other in a cycle
 */
export function sortByDependencies(
  nodes: readonly string[],
  graph: ReadonlyMap<string, ReadonlySet<string>>,
): string[] {
  const cycle = findCycle(graph);
  if (cycle !== undefined) {
    throw new Error(`Cycle: ${cycle.join(" -> ")}`);
  }
  const remaining = new Set(nodes);
  const sorted: string[] = [];
  while (remaining.size > 0) {
    const next = [...remaining].find((node) =>
      [...(graph.get(node) ?? [])].every((dependency) => !remaining.has(dependency)),
    );
    if (next === undefined) {
      throw new Error(`Couldn't sort ${[...remaining].join(", ")}`);
    }
    remaining.delete(next);
    sorted.push(next);
  }
  return sorted;
}

export type { ReferenceKind };
