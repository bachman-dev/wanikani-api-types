import { type ComponentIndex, indexComponents, isAlias, resolveAlias } from "./components.js";
import { dependencyGraph, sortByDependencies } from "./graph.js";
import {
  type ConstantObject,
  type ModuleDefinition,
  type OpenApiDocument,
  type RevisionDefinition,
  type SchemaObject,
  refName,
} from "./openapi.js";
import { objectProperties } from "./shape.js";
import validateDocument from "./validate.js";

/*
Building a document fills in keywords derived from extensions: `minimum` and `maximum` from the constants named by
`x-minimum-ref` and `x-maximum-ref`, and the properties of `x-partial-of` objects.
*/
function resolveSchema(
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

function definitionOf(name: string, schema: SchemaObject, components: ComponentIndex): Definition {
  if (isAlias(schema)) {
    return { kind: "alias", name, target: resolveAlias(name, components), docs: schema };
  }
  return { kind: "schema", name, schema, typeGuard: schema["x-type-guard"] === true, docs: schema };
}

/** A named constant, exported by generated packages. */
export interface ConstantDefinition {
  readonly kind: "constant";
  readonly name: string;
  readonly value: number | string;

  /** The name of the schema component used to annotate the constant's type, if any. */
  readonly type?: string;

  /** The constant object, whose annotations document the constant. */
  readonly docs: ConstantObject;
}

/** Another name for a schema component; a component that's only a `$ref`, besides annotations. */
export interface AliasDefinition {
  readonly kind: "alias";
  readonly name: string;

  /** The name of the aliased component, following any aliases it names in turn. */
  readonly target: string;

  /** The alias' schema, whose annotations document the alias. */
  readonly docs: SchemaObject;
}

/** A named schema component, exported by generated packages. */
export interface SchemaDefinition {
  readonly kind: "schema";
  readonly name: string;
  readonly schema: SchemaObject;

  /** Whether runtime schema libraries should export an `is<Name>` type guard (`x-type-guard`). */
  readonly typeGuard: boolean;

  /** The component's schema, whose annotations document the component. */
  readonly docs: SchemaObject;
}

export type Definition = AliasDefinition | ConstantDefinition | SchemaDefinition;

/** A group of definitions generated into one file, e.g. `assignments.ts`. */
export interface Module {
  /** The file name, without an extension. */
  readonly name: string;

  /**
   * The definitions, in the order they're generated: constants first, then schema components, each after any in the
   * same module it depends on. Inline (`x-inline`) components aren't included, since they aren't exported.
   */
  readonly definitions: readonly Definition[];
}

/** A WaniKani API revision, generated into its own folder, e.g. `v20170710`. */
export interface Revision {
  /** The WaniKani API revision, e.g. `20170710`. */
  readonly revision: string;

  /** The folder name of the revision, e.g. `v20170710`. */
  readonly folder: string;

  /** The revision's OpenAPI 3.2 document. */
  readonly document: OpenApiDocument;

  /** Lookups of the document's components. */
  readonly components: ComponentIndex;

  /** The modules, sorted by name. */
  readonly modules: readonly Module[];

  /** Custom error messages used by schemas, keyed by name, with their default (English) text. */
  readonly messages: Readonly<Record<string, string>>;

  /**
   * Finds the module a component is generated into.
   *
   * @throws {Error} If there's no such component
   */
  moduleOf: (name: string) => Module;
}

/**
 * Defines a module of a revision: a fragment of its OpenAPI document, holding the components generated into one file.
 *
 * @param module The module's components
 * @returns The module
 */
export function defineModule(module: ModuleDefinition): ModuleDefinition {
  return module;
}

/**
 * Builds a revision's OpenAPI document from its definition: each module's components are combined, tagged with their
 * module (`x-module`), and keywords derived from extensions are filled in.
 *
 * @param definition The revision's definition
 * @returns The document, and any problems found while combining modules
 */
export function buildDocument(definition: RevisionDefinition): { document: OpenApiDocument; problems: string[] } {
  const problems: string[] = [];
  const schemas: Record<string, SchemaObject> = {};
  const constants: Record<string, ConstantObject> = {};

  for (const [moduleName, module] of Object.entries(definition["x-modules"])) {
    const add = <T extends object>(
      target: Record<string, T>,
      entries: Readonly<Record<string, T>> | undefined,
    ): void => {
      for (const [name, component] of Object.entries(entries ?? {})) {
        if (Object.hasOwn(schemas, name) || Object.hasOwn(constants, name)) {
          problems.push(`${name} is defined more than once`);
        }
        target[name] = { ...component, "x-module": moduleName };
      }
    };
    add(schemas, module.components.schemas);
    add(constants, module.components["x-constants"]);
  }

  const components = indexComponents({ components: { schemas, "x-constants": constants } });
  const resolved = Object.fromEntries(
    Object.entries(schemas).map(([name, schema]) => [name, resolveSchema(schema, components, problems, name)]),
  );

  const { components: shared, "x-modules": _modules, ...rest } = definition;
  return {
    document: {
      ...rest,
      components: { schemas: resolved, "x-constants": constants, "x-messages": shared?.["x-messages"] ?? {} },
    },
    problems,
  };
}

/**
 * Creates the model generators use from a revision's OpenAPI document.
 *
 * @param document A built OpenAPI document
 * @returns The revision
 * @throws {Error} If the document is invalid
 */
export function createRevision(document: OpenApiDocument): Revision {
  const problems = validateDocument(document);
  if (problems.length > 0) {
    throw new Error(
      `Invalid schema for revision ${document.info.version}:\n${problems.map((problem) => `- ${problem}`).join("\n")}`,
    );
  }

  const components = indexComponents(document);
  const graph = dependencyGraph(components);
  const moduleNames = [
    ...new Set(
      [...components.schemas.values(), ...components.constants.values()].map(
        (component) => component["x-module"] ?? "",
      ),
    ),
  ].toSorted();

  const modulesByComponent = new Map<string, Module>();
  const modules = moduleNames.map((moduleName): Module => {
    const definitions: Definition[] = [];
    const module: Module = { name: moduleName, definitions };
    for (const [name, constant] of components.constants) {
      if (constant["x-module"] === moduleName) {
        definitions.push({
          kind: "constant",
          name,
          value: constant.const,
          ...(constant.$ref === undefined ? {} : { type: refName(constant.$ref) }),
          docs: constant,
        });
        modulesByComponent.set(name, module);
      }
    }
    const names = [...components.schemas]
      .filter(([, schema]) => schema["x-module"] === moduleName)
      .map(([name]) => name);
    for (const name of names) {
      modulesByComponent.set(name, module);
    }
    for (const name of sortByDependencies(names, graph)) {
      const schema = components.schemas.get(name);
      if (schema !== undefined && schema["x-inline"] !== true) {
        definitions.push(definitionOf(name, schema, components));
      }
    }
    return module;
  });

  return {
    revision: document.info.version,
    folder: `v${document.info.version}`,
    document,
    components,
    modules,
    messages: document.components["x-messages"] ?? {},
    moduleOf: (name): Module => {
      const module = modulesByComponent.get(name);
      if (module === undefined) {
        throw new Error(`${name} isn't part of any module in the revision`);
      }
      return module;
    },
  };
}

/**
 * Defines a revision: builds its OpenAPI document from its modules, and validates that it can be generated.
 *
 * @param definition The revision's info, shared components, and modules
 * @returns The revision
 * @throws {Error} If the revision is invalid
 */
export function defineRevision(definition: RevisionDefinition): Revision {
  const { document, problems } = buildDocument(definition);
  if (problems.length > 0) {
    throw new Error(
      `Invalid schema for revision ${document.info.version}:\n${problems.map((problem) => `- ${problem}`).join("\n")}`,
    );
  }
  return createRevision(document);
}
