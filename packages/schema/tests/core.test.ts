import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  GENERATED_HEADER,
  HTTP_METHODS,
  type ModuleDefinition,
  type NumberShape,
  type OpenApiDocument,
  type Paths,
  type RevisionDefinition,
  type SchemaObject,
  buildDocument,
  createModuleScope,
  createRevision,
  defineGenerator,
  defineModule,
  defineRevision,
  findCycle,
  generatePackageFiles,
  hasDeprecatedProperties,
  indexComponents,
  isObjectComponent,
  joinBlocks,
  numberChecks,
  numberComponent,
  objectProperties,
  referencesOf,
  renderImport,
  renderJsDoc,
  renderKey,
  schemaComponent,
  shapeOf,
  sortByDependencies,
  validateDocument,
  walkSchema,
  writeGeneratedFiles,
} from "../src/core/index.js";
import { revision, revisions } from "../src/index.js";

vi.setConfig({ testTimeout: 5000 });

/**
 * Defines a test revision from modules.
 *
 * @param modules The revision's modules
 * @param messages The revision's custom messages
 * @returns The revision's definition
 */
function testRevision(
  modules: Record<string, ModuleDefinition>,
  messages: Record<string, string> = {},
): RevisionDefinition {
  return {
    openapi: "3.1.1",
    info: { title: "Test", version: "20000101" },
    components: { "x-messages": messages },
    "x-modules": modules,
  };
}

/**
 * Builds a test document from a single module of schemas.
 *
 * @param schemas The schema components
 * @param messages The revision's custom messages
 * @returns The built document
 */
function testDocument(schemas: Record<string, SchemaObject>, messages: Record<string, string> = {}): OpenApiDocument {
  return buildDocument(testRevision({ test: defineModule({ components: { schemas } }) }, messages)).document;
}

const SAFE_INTEGER: SchemaObject = { type: "integer", minimum: 0 };

/**
 * Creates an option of a union discriminated by its `kind` property.
 *
 * @param kind The option's `kind`
 * @returns The option's schema
 */
function discriminatedOption(kind: string): SchemaObject {
  return { type: "object", required: ["kind"], properties: { kind: { type: "string", const: kind } } };
}

/**
 * Lists the problems of a test document built from a single module of schemas.
 *
 * @param schemas The schema components
 * @param messages The revision's custom messages
 * @returns The document's problems
 */
function problemsOf(schemas: Record<string, SchemaObject>, messages: Record<string, string> = {}): string[] {
  return validateDocument(testDocument(schemas, messages));
}

/**
 * Gets the shape of a number schema.
 *
 * @param schema A number schema
 * @param components The document's components
 * @returns The number's shape
 * @throws {TypeError} If the schema isn't a number
 */
function numberShapeOf(schema: SchemaObject, components: ReturnType<typeof indexComponents>): NumberShape {
  const shape = shapeOf(schema, components);
  if (shape.kind !== "number") {
    throw new TypeError("Expected a number");
  }
  return shape;
}

/**
 * Checks that a value is an OpenAPI document.
 *
 * @param value A value
 * @returns Whether the value is a document
 */
function isDocument(value: unknown): value is OpenApiDocument {
  return typeof value === "object" && value !== null && "openapi" in value && "components" in value;
}

/**
 * Treats a value as an OpenAPI document, e.g. one with keywords its types don't allow, as it could be read from JSON.
 *
 * @param value A value
 * @returns The document
 * @throws {TypeError} If the value isn't a document
 */
function asDocument(value: unknown): OpenApiDocument {
  if (!isDocument(value)) {
    throw new TypeError("Expected a document");
  }
  return value;
}

/**
 * Copies a document through JSON, as it would be read from the CLI's output.
 *
 * @param document The document
 * @returns The copied document
 * @throws {TypeError} If the copy isn't a document
 */
function throughJson(document: OpenApiDocument): OpenApiDocument {
  // oxlint-disable-next-line unicorn/prefer-structured-clone -- The copy should be the JSON the CLI prints
  const parsed: unknown = JSON.parse(JSON.stringify(document));
  if (!isDocument(parsed)) {
    throw new TypeError("Expected a document");
  }
  return parsed;
}

/**
 * Lists the IDs of a document's operations.
 *
 * @param document An OpenAPI document
 * @returns The operation IDs
 */
function operationIdsOf(document: OpenApiDocument): string[] {
  return Object.values(document.paths ?? {}).flatMap((item) =>
    HTTP_METHODS.flatMap((method) => item[method]?.operationId ?? []),
  );
}

/**
 * Renders an empty file, as a test generator.
 *
 * @returns An empty string
 */
function renderNothing(): string {
  return "";
}

describe("renderJsDoc", () => {
  it("renders a description-only comment on one line", () => {
    expect(renderJsDoc({ description: "Hello." })).toBe("/** Hello. */");
  });
  it("renders nothing without docs", () => {
    expect(renderJsDoc(undefined)).toBe("");
    expect(renderJsDoc({ title: "Only a title" })).toBe("");
  });
  it("renders paragraphs and tags after the description", () => {
    expect(
      renderJsDoc(
        {
          description: "Hello.\n\n- A\n- B",
          "x-remarks": "Note.",
          externalDocs: { url: "https://example.com" },
        },
        { tags: ["@returns Nothing"] },
      ),
    ).toBe(
      [
        "/**",
        " * Hello.",
        " *",
        " * - A",
        " * - B",
        " *",
        " * @remarks Note.",
        " * @see {@link https://example.com}",
        " * @returns Nothing",
        " */",
      ].join("\n"),
    );
  });
  it("renders the description of a deprecated schema as the @deprecated tag", () => {
    expect(renderJsDoc({ description: "Use something else.", deprecated: true })).toBe(
      "/** @deprecated Use something else. */",
    );
    expect(renderJsDoc({ deprecated: true })).toBe("/** @deprecated */");
  });
});

describe("shapeOf", () => {
  const document = testDocument({
    SafeInteger: SAFE_INTEGER,
    Alias: { description: "Another name", $ref: "#/components/schemas/SafeInteger" },
    Inline: { "x-inline": true, type: "string" },
    Base: { type: "object", required: ["a"], properties: { a: { type: "string" } } },
    Derived: {
      allOf: [{ $ref: "#/components/schemas/Base" }, { type: "object", properties: { b: { type: "boolean" } } }],
    },
  });
  const components = indexComponents(document);
  const shape = (schema: SchemaObject): ReturnType<typeof shapeOf> => shapeOf(schema, components);

  it("tells objects extending non-objects, and nullable unions, apart", () => {
    const string = testDocument({ Text: { type: "string" } });
    const textComponents = indexComponents(string);
    expect(
      shapeOf({ allOf: [{ $ref: "#/components/schemas/Text" }, { type: "object" }] }, textComponents),
    ).toMatchObject({ kind: "allOf" });
    expect(shape({ allOf: [{ type: "object", properties: { a: { type: "string" } } }] })).toMatchObject({
      kind: "allOf",
    });
    expect(shape({ oneOf: [{ type: "string" }, { type: "integer" }, { type: "null" }] })).toStrictEqual({
      kind: "nullable",
      schema: { oneOf: [{ type: "string" }, { type: "integer" }] },
    });
  });
  it("only treats existing objects as object components, and numbers as number components", () => {
    expect(isObjectComponent("Missing", components)).toBe(false);
    expect(isObjectComponent("Base", components)).toBe(true);
    expect(() => numberComponent("Base", components)).toThrow("Base isn't a number, so it can't be extended by one");
    expect(objectProperties("SafeInteger", components)).toStrictEqual([]);
    expect(() => schemaComponent("Missing", components)).toThrow("There's no schema component named Missing");
  });
  it("follows aliases of references", () => {
    expect(shape({ $ref: "#/components/schemas/Alias" })).toMatchObject({ kind: "$ref", name: "SafeInteger" });
  });
  it("marks references to inline components", () => {
    expect(shape({ $ref: "#/components/schemas/Inline" })).toMatchObject({ kind: "$ref", inline: true });
  });
  it("makes a number extending a reference with number keywords next to it", () => {
    expect(shape({ $ref: "#/components/schemas/SafeInteger", maximum: 5 })).toStrictEqual({
      kind: "number",
      integer: false,
      base: "SafeInteger",
      maximum: { value: 5 },
    });
  });
  it("makes nullable schemas from type arrays and null options", () => {
    expect(shape({ type: ["string", "null"], enum: ["a", null] })).toStrictEqual({
      kind: "nullable",
      schema: { type: "string", enum: ["a"] },
    });
    expect(shape({ oneOf: [{ $ref: "#/components/schemas/Base" }, { type: "null" }] })).toStrictEqual({
      kind: "nullable",
      schema: { $ref: "#/components/schemas/Base" },
    });
  });
  it("tells unions apart from discriminated unions", () => {
    expect(shape({ anyOf: [{ type: "string" }, { type: "boolean" }] })).toMatchObject({ kind: "anyOf" });
    expect(
      shape({ oneOf: [{ type: "string" }, { type: "boolean" }], discriminator: { propertyName: "kind" } }),
    ).toMatchObject({ kind: "oneOf", discriminator: "kind" });
  });
  it("tells objects extending others apart from intersections", () => {
    expect(shape(schemaComponent("Derived", components))).toMatchObject({ kind: "object", extends: ["Base"] });
    expect(
      shape({ allOf: [{ type: "object", properties: {} }, { oneOf: [{ type: "string" }, { type: "number" }] }] }),
    ).toMatchObject({ kind: "allOf" });
  });
  it("labels tuple items with their titles", () => {
    expect(
      shape({
        type: "array",
        prefixItems: [{ title: "first", type: "string" }],
        items: { title: "rest", type: "string" },
        minItems: 1,
        uniqueItems: true,
      }),
    ).toMatchObject({ kind: "tuple", prefixItems: [{ label: "first" }], items: { label: "rest" }, unique: {} });
  });
  it("throws for unsupported schemas", () => {
    expect(() => shape({ type: "array" })).toThrow("Unsupported schema");
  });
});

describe("numberChecks", () => {
  it("doesn't repeat checks inherited from the base", () => {
    const components = indexComponents(testDocument({ SafeInteger: SAFE_INTEGER }));
    const extended = numberShapeOf(
      { $ref: "#/components/schemas/SafeInteger", type: "integer", minimum: 0 },
      components,
    );
    expect(numberChecks(extended, components)).toStrictEqual({ integer: false });
    const raised = numberShapeOf({ $ref: "#/components/schemas/SafeInteger", minimum: 1 }, components);
    expect(numberChecks(raised, components)).toStrictEqual({ integer: false, minimum: { value: 1 } });
  });
  it("only adds a maximum lower than the inherited one", () => {
    const components = indexComponents(
      testDocument({
        SafeInteger: SAFE_INTEGER,
        Level: { $ref: "#/components/schemas/SafeInteger", minimum: 1, maximum: 60 },
      }),
    );
    const lowered = numberShapeOf({ $ref: "#/components/schemas/Level", maximum: 30 }, components);
    expect(numberChecks(lowered, components)).toStrictEqual({ integer: false, maximum: { value: 30 } });
    const same = numberShapeOf({ $ref: "#/components/schemas/Level", maximum: 60 }, components);
    expect(numberChecks(same, components)).toStrictEqual({ integer: false });
  });
});

describe("buildDocument", () => {
  const definition = testRevision({
    numbers: defineModule({
      components: {
        "x-constants": { MAX: { description: "The maximum.", const: 9 } },
        schemas: { Small: { type: "integer", "x-maximum-ref": "#/components/x-constants/MAX" } },
      },
    }),
    objects: defineModule({
      components: {
        schemas: {
          Base: { type: "object", required: ["a"], properties: { a: { description: "A.", type: "string" } } },
          Derived: {
            allOf: [
              { $ref: "#/components/schemas/Base" },
              { type: "object", required: ["b"], properties: { b: { type: "boolean" } } },
            ],
          },
          Partial: { "x-partial-of": "#/components/schemas/Derived" },
        },
      },
    }),
  });

  it("tags components with their module, and fills in keywords derived from extensions", () => {
    const { document, problems } = buildDocument(definition);
    expect(problems).toStrictEqual([]);
    expect(document.components["x-constants"]?.MAX?.["x-module"]).toBe("numbers");
    expect(document.components.schemas?.Small).toMatchObject({ maximum: 9, "x-module": "numbers" });
    expect(document.components.schemas?.Partial).toStrictEqual({
      "x-partial-of": "#/components/schemas/Derived",
      "x-module": "objects",
      type: "object",
      properties: { a: { description: "A.", type: "string" }, b: { type: "boolean" } },
    });
  });
  it("reports components defined more than once, and bounds that don't match their constant", () => {
    const { problems } = buildDocument(
      testRevision({
        one: defineModule({ components: { "x-constants": { Same: { const: 1 } } } }),
        two: defineModule({
          components: {
            schemas: { Same: { type: "integer", minimum: 2, "x-minimum-ref": "#/components/x-constants/Same" } },
          },
        }),
      }),
    );
    expect(problems).toStrictEqual([
      "Same is defined more than once",
      "Same has a minimum of 2, but x-minimum-ref names a constant of 1",
    ]);
  });
});

describe("validateDocument", () => {
  it("accepts the supported revisions", () => {
    expect.hasAssertions();
    for (const supported of revisions) {
      expect(validateDocument(supported.document)).toStrictEqual([]);
    }
  });
  it("reports references that don't exist", () => {
    expect(problemsOf({ A: { $ref: "#/components/schemas/Missing" } })).toStrictEqual([
      "A references #/components/schemas/Missing, which doesn't exist",
    ]);
  });
  it("reports unions and intersections with too few options, and repeated required properties", () => {
    expect(
      problemsOf({
        Union: { oneOf: [{ type: "string" }] },
        Intersection: { allOf: [{ type: "object", properties: { a: { type: "string" } } }] },
        Repeated: { type: "object", required: ["a", "a"], properties: { a: { type: "string" } } },
      }),
    ).toStrictEqual([
      "Union needs at least two options",
      "Intersection needs at least two schemas, unless it's an object extending another",
      "Repeated lists a required property more than once",
    ]);
  });
  it("reports partials and bounds that name the wrong kind of component", () => {
    const { document } = buildDocument(
      testRevision({
        test: defineModule({
          components: {
            "x-constants": { NAME: { const: "a" } },
            schemas: {
              Text: { type: "string" },
              MissingPartial: { "x-partial-of": "#/components/schemas/Missing" },
              TextPartial: { "x-partial-of": "#/components/schemas/Text" },
              Named: { type: "integer", "x-minimum-ref": "#/components/x-constants/NAME" },
              Extended: { $ref: "#/components/schemas/Text", minimum: 1 },
            },
          },
        }),
      }),
    );
    expect(validateDocument(document)).toStrictEqual([
      "MissingPartial references #/components/schemas/Missing, which doesn't exist",
      "TextPartial is a partial of #/components/schemas/Text, which isn't an object",
      "Named has a x-minimum-ref naming a constant that isn't a number",
      "Extended has number keywords next to $ref, but Text isn't a number",
    ]);
  });
  it("reports keywords used with the wrong type", () => {
    expect(
      validateDocument(
        asDocument({
          openapi: "3.1.1",
          info: { title: "Test", version: "20000101" },
          components: {
            schemas: {
              Not: { "x-module": "test", not: { type: "string" } },
              Enum: { "x-module": "test", enum: ["a"] },
              Date: { "x-module": "test", type: "string", "x-js-type": "Date" },
            },
          },
        }),
      ),
    ).toStrictEqual([
      "Not has a not other than {}, which isn't supported",
      'Enum has an enum, which needs a type of "string"',
      'Date has an x-js-type of Date, which needs a type of "string" and a format of "date-time"',
    ]);
  });
  it("reports components that are misnamed, outside a module, or have unsupported keywords", () => {
    expect(
      validateDocument(
        asDocument({
          openapi: "3.1.1",
          info: { title: "Test", version: "20000101" },
          components: {
            "x-constants": {
              Same: { const: 1, "x-module": "test" },
              "bad name": { const: 1, "x-module": "test" },
              Orphan: { const: 1 },
              Extra: { const: 1, minimum: 0, "x-module": "test" },
              Flag: { const: true, "x-module": "test" },
            },
            schemas: {
              Same: { type: "string", "x-module": "test" },
              "bad-name": { type: "string", "x-module": "test" },
              Lonely: { type: "string" },
              Hidden: { type: "string", "x-inline": true, "x-type-guard": true, "x-module": "test" },
              Alias: { $ref: "#/components/schemas/Same", "x-type-guard": true, "x-module": "test" },
            },
          },
        }),
      ),
    ).toStrictEqual([
      "Same is defined more than once",
      "bad name isn't a valid name for a constant",
      "Orphan isn't part of a module",
      "Extra has minimum, which isn't supported for a constant",
      "Flag needs a const value that's a number or string",
      "bad-name isn't a valid name for a schema",
      "Lonely isn't part of a module",
      "Hidden has x-type-guard, but isn't exported since it has x-inline",
      "Alias has x-type-guard, but is an alias",
    ]);
  });
  it("reports a constant typed with a schema that doesn't exist", () => {
    const { document } = buildDocument(
      testRevision({
        test: defineModule({
          components: { "x-constants": { TYPED: { const: 1, "x-type-ref": "#/components/schemas/Missing" } } },
        }),
      }),
    );
    expect(validateDocument(document)).toStrictEqual([
      "TYPED references #/components/schemas/Missing, which doesn't exist",
    ]);
  });
  it("reports keywords the generators don't support", () => {
    // oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- Not a supported keyword
    expect(problemsOf({ A: { type: "string", pattern: "^a$" } as SchemaObject })).toStrictEqual([
      "A has pattern, which isn't supported for a schema with a shape of string",
    ]);
    expect(problemsOf({ A: { type: "string", minimum: 1 } })).toStrictEqual([
      "A has minimum, which isn't supported for a schema with a shape of string",
    ]);
  });
  it("reports a nullable enum without null", () => {
    expect(problemsOf({ A: { type: ["string", "null"], enum: ["a"] } })).toStrictEqual([
      'A has a type including "null", so its enum needs to include null',
    ]);
  });
  it("reports required properties that don't exist", () => {
    expect(problemsOf({ A: { type: "object", required: ["b"], properties: {} } })).toStrictEqual([
      'A requires "b", which isn\'t one of its properties',
    ]);
  });
  it("reports messages that don't exist or aren't used", () => {
    expect(
      problemsOf({ A: { anyOf: [{ type: "string" }, { type: "boolean" }], "x-messages": { allOf: "missing" } } }),
    ).toStrictEqual([
      "A has a message for allOf, which it doesn't use",
      'A uses the message "missing", which isn\'t in components["x-messages"]',
    ]);
  });
  it("reports brands and component-only keywords that aren't on a component", () => {
    expect(
      problemsOf({
        A: { type: "object", properties: { b: { type: "string", "x-brand": true, "x-type-guard": true } } },
      }),
    ).toStrictEqual([
      "A.properties.b has x-type-guard, which is only allowed for a component",
      "A.properties.b has x-brand, which is only allowed for a component's top-level schema",
    ]);
  });
  it("reports objects extending an inline component", () => {
    expect(
      problemsOf({
        Inline: { "x-inline": true, type: "object", properties: { a: { type: "string" } } },
        Extended: {
          allOf: [{ $ref: "#/components/schemas/Inline" }, { type: "object", properties: { b: { type: "string" } } }],
        },
      }),
    ).toStrictEqual(["Extended extends Inline, which can't be extended since it has x-inline"]);
  });
  it("reports discriminated options without a const property", () => {
    expect(
      problemsOf({
        A: {
          oneOf: [
            { type: "object", required: ["kind"], properties: { kind: { type: "string", const: "a" } } },
            { type: "object", properties: { kind: { type: "string" } } },
          ],
          discriminator: { propertyName: "kind" },
        },
      }),
    ).toStrictEqual(['A option 1 needs a required "kind" property with a const value']);
  });
  it("finds the discriminator of options that are references, and checks their mapping", () => {
    expect(
      problemsOf({
        B: discriminatedOption("b"),
        C: discriminatedOption("c"),
        Same: discriminatedOption("b"),
        Valid: {
          oneOf: [{ $ref: "#/components/schemas/B" }, { $ref: "#/components/schemas/C" }],
          discriminator: {
            propertyName: "kind",
            mapping: { b: "#/components/schemas/B", c: "#/components/schemas/C" },
          },
        },
        Invalid: {
          oneOf: [{ $ref: "#/components/schemas/B" }, { $ref: "#/components/schemas/Same" }, discriminatedOption("d")],
          discriminator: {
            propertyName: "kind",
            mapping: { b: "#/components/schemas/C", e: "#/components/schemas/C" },
          },
        },
      }),
    ).toStrictEqual([
      'Invalid has options with the same "kind" value',
      'Invalid needs a discriminator mapping of "b" to #/components/schemas/B',
      'Invalid needs a discriminator mapping of "b" to #/components/schemas/Same',
      "Invalid has a discriminator mapping, so option 2 needs to be a $ref",
      'Invalid has a discriminator mapping of "e", which none of its options have',
    ]);
  });
  it("reports tuples whose items can be missing, or are only partly labelled", () => {
    expect(
      problemsOf({
        A: { type: "array", prefixItems: [{ title: "first", type: "string" }], items: { type: "string" } },
      }),
    ).toStrictEqual([
      "A needs a minItems of 1, so each of its prefixItems is required",
      "A needs a title for all of its items, or none of them",
    ]);
  });
  it("reports components and modules that depend on each other in a cycle", () => {
    const { document } = buildDocument(
      testRevision({
        one: defineModule({
          components: { schemas: { A: { type: "array", items: { $ref: "#/components/schemas/B" } } } },
        }),
        two: defineModule({
          components: { schemas: { B: { type: "array", items: { $ref: "#/components/schemas/A" } } } },
        }),
      }),
    );
    expect(validateDocument(document)).toStrictEqual([
      "Components depend on each other in a cycle: A -> B -> A",
      "Modules depend on each other in a cycle: one -> two -> one",
    ]);
  });
});

describe("paths", () => {
  const things = defineModule({
    components: {
      schemas: {
        Name: { type: "string" },
        Thing: { type: "object", properties: { name: { type: "string" } } },
        ThingParameters: {
          type: "object",
          required: ["name"],
          properties: {
            ids: { description: "Only these things.", type: "array", items: { type: "integer" } },
            name: { type: "string" },
            flagged: { type: "boolean", "x-empty-value": true },
          },
        },
      },
    },
    paths: {
      "/things": {
        get: {
          operationId: "getThings",
          tags: ["Things"],
          parameters: [{ $ref: "#/components/parameters/Revision" }],
          "x-query": "#/components/schemas/ThingParameters",
          responses: {
            200: {
              description: "The things.",
              content: { "application/json": { schema: { $ref: "#/components/schemas/Thing" } } },
            },
          },
        },
      },
    },
  });
  const definition: RevisionDefinition = {
    ...testRevision({ things }),
    security: [{ token: [] }],
    tags: [{ name: "Things" }],
    components: {
      securitySchemes: { token: { type: "http", scheme: "bearer" } },
      parameters: { Revision: { name: "Revision", in: "header", schema: { type: "string" } } },
    },
  };

  /**
   * Lists the problems of a test revision with the given paths added to its module.
   *
   * @param paths The paths to add
   * @returns The document's problems
   */
  function pathProblemsOf(paths: Paths): string[] {
    const module = { ...things, paths: { ...things.paths, ...paths } };
    return validateDocument(buildDocument({ ...definition, "x-modules": { things: module } }).document);
  }

  const success = { 200: { description: "OK." } };

  it("adds each operation's query parameters, with arrays as comma-separated values", () => {
    const { document, problems } = buildDocument(definition);
    expect(problems).toStrictEqual([]);
    expect(validateDocument(document)).toStrictEqual([]);
    expect(document.paths?.["/things"]?.["x-module"]).toBe("things");
    expect(document.paths?.["/things"]?.get?.parameters).toStrictEqual([
      { $ref: "#/components/parameters/Revision" },
      {
        name: "ids",
        in: "query",
        description: "Only these things.",
        style: "form",
        explode: false,
        schema: { type: "array", items: { type: "integer" } },
      },
      { name: "name", in: "query", required: true, schema: { type: "string" } },
      {
        name: "flagged",
        in: "query",
        allowEmptyValue: true,
        schema: { type: "boolean", "x-empty-value": true },
      },
    ]);
  });
  it("reports paths defined more than once", () => {
    expect(buildDocument({ ...definition, "x-modules": { things, again: things } }).problems).toStrictEqual([
      "Name is defined more than once",
      "Thing is defined more than once",
      "ThingParameters is defined more than once",
      "The path /things is defined more than once",
    ]);
  });
  it("reports path parameters that don't match their path", () => {
    expect(
      pathProblemsOf({
        "/things/{id}": { get: { operationId: "getThing", responses: success } },
        "/other/{id}": {
          parameters: [{ name: "key", in: "path", schema: { type: "string" } }],
          get: { operationId: "getOther", responses: success },
        },
      }),
    ).toStrictEqual([
      'paths["/things/{id}"].get needs a path parameter named id',
      'paths["/other/{id}"].parameters[0] is a path parameter, so it needs to be required',
      'paths["/other/{id}"].get needs a path parameter named id',
      'paths["/other/{id}"].get has a path parameter named key, which isn\'t in its path',
    ]);
  });
  it("reports operations that are misnamed, untagged or unsecured", () => {
    expect(
      pathProblemsOf({
        "/a": { get: { operationId: "getThings", tags: ["Missing"], security: [{ missing: [] }], responses: success } },
        "/b": { put: { operationId: "not valid", responses: { default: { description: "Error." } } } },
        "/c": {},
      }),
    ).toStrictEqual([
      'paths["/a"].get has the operationId getThings, which is used more than once',
      "paths[\"/a\"].get has the tag Missing, which isn't in the document's tags",
      'paths["/a"].get requires the security scheme missing, which doesn\'t exist',
      'paths["/b"].put has the operationId not valid, which isn\'t a valid name',
      'paths["/b"].put needs a successful (2XX) response',
      'paths["/c"] needs at least one operation',
    ]);
  });
  it("reports references that don't exist, and unsupported parameters and schemas", () => {
    expect(
      pathProblemsOf({
        "/a": {
          get: {
            operationId: "getA",
            "x-query": "#/components/schemas/Thing",
            parameters: [
              { $ref: "#/components/parameters/Missing" },
              { name: "Revision", in: "header", allowEmptyValue: true, schema: { type: "string" } },
              { name: "Revision", in: "header", schema: { type: "string" } },
            ],
            responses: {
              200: { description: "OK.", headers: { Missing: { $ref: "#/components/headers/Missing" } } },
              404: { $ref: "#/components/responses/Missing" },
            },
          },
        },
        "/b": {
          post: {
            operationId: "postB",
            "x-query": "#/components/schemas/Missing",
            requestBody: { content: { "application/json": { schema: { type: "string", minimum: 1 } } } },
            responses: success,
          },
        },
        "/c": { get: { operationId: "getC", "x-query": "#/components/schemas/ThingParameters", responses: success } },
        "/d": { get: { operationId: "getD", "x-query": "#/components/schemas/Name", responses: success } },
      }),
    ).toStrictEqual([
      'paths["/a"].get.parameters[0] references #/components/parameters/Missing, which doesn\'t exist',
      'paths["/a"].get.parameters[1] has allowEmptyValue, which is only allowed for a query parameter',
      'paths["/a"].get has the header parameter "Revision" more than once',
      'paths["/a"].get.responses["200"].headers["Missing"] references #/components/headers/Missing, which doesn\'t exist',
      'paths["/a"].get.responses["404"] references #/components/responses/Missing, which doesn\'t exist',
      'paths["/b"].post references #/components/schemas/Missing, which doesn\'t exist',
      'paths["/b"].post.requestBody.content["application/json"].schema has minimum, which isn\'t supported for a schema with a shape of string',
      'paths["/d"].get has an x-query of #/components/schemas/Name, which isn\'t an object',
    ]);
  });
  it("reports paths that are malformed or outside a module, and repeated tags", () => {
    expect(
      validateDocument(
        asDocument({
          openapi: "3.1.1",
          info: { title: "Test", version: "20000101" },
          tags: [{ name: "Things" }, { name: "Things" }],
          paths: { things: { get: { operationId: "getThings", responses: { 200: { description: "OK." } } } } },
          components: {},
        }),
      ),
    ).toStrictEqual([
      "The document lists a tag more than once",
      'paths["things"] needs to start with /',
      'paths["things"] isn\'t part of a module',
    ]);
  });
});

describe("defineRevision", () => {
  it("throws with every problem in the revision", () => {
    expect(() =>
      defineRevision(
        testRevision({
          one: defineModule({ components: { schemas: { Duplicate: { type: "string" } } } }),
          two: defineModule({ components: { schemas: { Duplicate: { type: "string" } } } }),
        }),
      ),
    ).toThrow("Invalid schema for revision 20000101:\n- Duplicate is defined more than once");
    expect(() => defineRevision(testRevision({ one: defineModule({ components: { schemas: { A: {} } } }) }))).toThrow(
      "Invalid schema for revision 20000101:\n- A uses keywords in a combination that isn't supported",
    );
  });
  it("orders constants first, then schemas after those they depend on, without inline components", () => {
    const defined = defineRevision(
      testRevision({
        test: defineModule({
          components: {
            schemas: {
              Later: { type: "array", items: { $ref: "#/components/schemas/Inline" } },
              Earlier: { type: "string" },
              Inline: { "x-inline": true, type: "array", items: { $ref: "#/components/schemas/Earlier" } },
              Alias: { $ref: "#/components/schemas/Earlier" },
            },
            "x-constants": { CONSTANT: { "x-type-ref": "#/components/schemas/Earlier", const: "a" } },
          },
        }),
      }),
    );
    expect(defined.folder).toBe("v20000101");
    expect(defined.modules[0]?.definitions.map((definition) => `${definition.kind}:${definition.name}`)).toStrictEqual([
      "constant:CONSTANT",
      "schema:Earlier",
      "schema:Later",
      "alias:Alias",
    ]);
    expect(defined.modules[0]?.definitions[0]).toMatchObject({ value: "a", type: "Earlier" });
    expect(() => defined.moduleOf("Missing")).toThrow("Missing isn't part of any module in the revision");
  });
});

describe("the latest revision", () => {
  it("can be recreated from its JSON document", () => {
    const recreated = createRevision(throughJson(revision.document));
    expect(recreated.modules).toStrictEqual(revision.modules);
  });
  it("tags every component with its module", () => {
    expect.hasAssertions();
    for (const component of [...revision.components.schemas.values(), ...revision.components.constants.values()]) {
      expect(component["x-module"]).toBeTypeOf("string");
    }
  });
  it("lists properties of objects, including inherited ones", () => {
    expect(
      objectProperties("StudyMaterialCreateData", revision.components).map((property) => property.key),
    ).toStrictEqual(["meaning_note", "meaning_synonyms", "reading_note", "subject_id"]);
  });
  it("follows inline components when listing references", () => {
    const parameters = schemaComponent("CollectionParameters", revision.components);
    expect([...referencesOf(parameters, revision.components)]).toStrictEqual([
      ["SafeInteger", "schema"],
      ["DatableString", "schema"],
    ]);
  });
  it("describes every operation, with its query parameters", () => {
    expect(operationIdsOf(revision.document)).toHaveLength(25);
    expect(revision.document.paths?.["/assignments"]?.get?.parameters).toContainEqual(
      expect.objectContaining({ name: "in_review", allowEmptyValue: true }),
    );
    expect(revision.document.paths?.["/subjects"]?.get?.parameters).toContainEqual(
      expect.objectContaining({ name: "types", style: "form", explode: false }),
    );
  });
  it("finds deprecated properties", () => {
    expect(
      revision.modules.filter((module) => hasDeprecatedProperties(module)).map((module) => module.name),
    ).toStrictEqual(["user"]);
  });
});

describe("walkSchema", () => {
  it("visits nested schemas with their path", () => {
    const paths: string[] = [];
    walkSchema(
      {
        type: "object",
        properties: { a: { type: "array", items: { anyOf: [{ type: "string" }, { type: "null" }] } } },
      },
      (_schema, schemaPath) => {
        paths.push(schemaPath);
      },
    );
    expect(paths).toStrictEqual([
      "",
      "properties.a",
      "properties.a.items",
      "properties.a.items.anyOf[0]",
      "properties.a.items.anyOf[1]",
    ]);
  });
});

describe("defineGenerator", () => {
  it("returns the generator as given", () => {
    const generator = { name: "test", module: renderNothing, revisionIndex: renderNothing, rootIndex: renderNothing };
    expect(defineGenerator(generator)).toBe(generator);
  });
});

describe("findCycle and sortByDependencies", () => {
  it("finds the first cycle", () => {
    const graph = new Map([
      ["a", new Set(["b"])],
      ["b", new Set(["c"])],
      ["c", new Set(["a"])],
    ]);
    expect(findCycle(graph)).toStrictEqual(["a", "b", "c", "a"]);
    expect(() => sortByDependencies(["a", "b", "c"], graph)).toThrow("Cycle: a -> b -> c -> a");
  });
  it("sorts nodes after their dependencies, otherwise keeping their order", () => {
    const graph = new Map([
      ["a", new Set(["c"])],
      ["b", new Set<string>()],
      ["c", new Set(["outside"])],
    ]);
    expect(findCycle(graph)).toBeUndefined();
    expect(sortByDependencies(["a", "b", "c"], graph)).toStrictEqual(["b", "c", "a"]);
  });
});

describe("createModuleScope", () => {
  it("only imports components from other modules", () => {
    const module = revision.moduleOf("Assignment");
    const scope = createModuleScope(module, revision);
    expect(scope.use("Assignment")).toBe("Assignment");
    expect(scope.use("SafeInteger")).toBe("SafeInteger");
    expect(scope.use("Level")).toBe("Level");
    expect([...scope.imports()].map(([imported, names]) => [imported.name, names])).toStrictEqual([
      ["base", ["Level", "SafeInteger"]],
    ]);
  });
});

describe("renderImport", () => {
  it("renders sorted, unique names", () => {
    expect(renderImport(["b", "a", "b"], "./module.js")).toBe('import { a, b } from "./module.js";');
  });
  it("renders a type-only import", () => {
    expect(renderImport(["A"], "./module.js", { type: true })).toBe('import type { A } from "./module.js";');
  });
  it("renders nothing without names", () => {
    expect(renderImport([], "./module.js")).toBe("");
  });
});

describe("joinBlocks", () => {
  it("separates non-empty blocks with an empty line", () => {
    expect(joinBlocks(["a", "", "b"])).toBe("a\n\nb\n");
  });
});

describe("renderKey", () => {
  it("only quotes keys that aren't identifiers", () => {
    expect(renderKey("data_updated_at")).toBe("data_updated_at");
    expect(renderKey("content-type")).toBe('"content-type"');
  });
});

describe("generatePackageFiles", () => {
  it("generates every module, revision index, and the package index", () => {
    const files = generatePackageFiles(revisions, {
      name: "test",
      module: (module) => module.name,
      revisionIndex: (current) => current.folder,
      rootIndex: (latest) => `latest: ${latest.folder}`,
    });
    expect(files).toHaveLength(revision.modules.length + 2);
    expect(files).toContainEqual({ path: "src/v20170710/assignments.ts", contents: "assignments" });
    expect(files).toContainEqual({ path: "src/v20170710/index.ts", contents: "v20170710" });
    expect(files.at(-1)).toStrictEqual({ path: "src/index.ts", contents: "latest: v20170710" });
  });
  it("throws without any revisions", () => {
    expect(() =>
      generatePackageFiles([], { name: "test", module: () => "", revisionIndex: () => "", rootIndex: () => "" }),
    ).toThrow("There are no revisions to generate");
  });
});

/**
 * A stand-in formatter that settles after one pass.
 *
 * @param _filePath The path of the file being formatted
 * @param contents The contents to format
 * @returns The formatted contents
 */
// oxlint-disable-next-line typescript/require-await -- Stands in for an asynchronous formatter
async function appendOnce(_filePath: string, contents: string): Promise<string> {
  const suffix = "// Formatted\n";
  return contents.endsWith(suffix) ? contents : `${contents}${suffix}`;
}

/**
 * A stand-in formatter that never settles.
 *
 * @param _filePath The path of the file being formatted
 * @param contents The contents to format
 * @returns The formatted contents
 */
// oxlint-disable-next-line typescript/require-await -- Stands in for an asynchronous formatter
async function appendAlways(_filePath: string, contents: string): Promise<string> {
  return `${contents}.`;
}

describe("writeGeneratedFiles", () => {
  it("writes formatted files and removes stale generated files only", async () => {
    expect.hasAssertions();
    const root = await fs.mkdtemp(path.join(tmpdir(), "wanikani-api-schema-"));
    try {
      const folder = path.join(root, "src");
      await fs.mkdir(folder);
      await fs.writeFile(path.join(folder, "stale.ts"), `${GENERATED_HEADER}\n`);
      await fs.writeFile(path.join(folder, "legacy.ts"), "// This file is generated by scripts/generate.ts\n");
      await fs.writeFile(path.join(folder, "manual.ts"), "// Hand-written\n");

      const result = await writeGeneratedFiles([{ path: "src/new.ts", contents: "export {};\n" }], {
        root,
        format: appendOnce,
      });

      expect(result.written).toStrictEqual([path.join("src", "new.ts")]);
      expect(result.removed.toSorted()).toStrictEqual([path.join("src", "legacy.ts"), path.join("src", "stale.ts")]);
      await expect(fs.readFile(path.join(folder, "new.ts"), "utf8")).resolves.toBe(
        `${GENERATED_HEADER}\n\nexport {};\n// Formatted\n`,
      );
      await expect(fs.readdir(folder)).resolves.toStrictEqual(["manual.ts", "new.ts"]);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
  it("writes files as generated without a formatter", async () => {
    expect.hasAssertions();
    const root = await fs.mkdtemp(path.join(tmpdir(), "wanikani-api-schema-"));
    try {
      await writeGeneratedFiles([{ path: "plain.ts", contents: "export {};\n" }], { root });
      await expect(fs.readFile(path.join(root, "plain.ts"), "utf8")).resolves.toBe(
        `${GENERATED_HEADER}\n\nexport {};\n`,
      );
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
  it("fails when formatting never settles", async () => {
    expect.hasAssertions();
    const root = await fs.mkdtemp(path.join(tmpdir(), "wanikani-api-schema-"));
    try {
      await expect(
        writeGeneratedFiles([{ path: "unsettled.ts", contents: "" }], {
          root,
          format: appendAlways,
        }),
      ).rejects.toThrow("didn't settle");
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});
