/*
The subset of the OpenAPI 3.1 specification (and its JSON Schema 2020-12 dialect) used to describe the WaniKani API,
along with the specification extensions (`x-` keys) that carry what JSON Schema can't express, such as branded strings or
custom error messages. See the package README for how each keyword is generated.

The same types describe both the schema as it's written in `src/<revision>/`, and the OpenAPI document built from it;
building only fills in keywords derived from extensions (e.g. `minimum` from `x-minimum-ref`), and tags each component
with the module it was written in.
*/

/** The prefix of a reference to a schema component, e.g. `#/components/schemas/Assignment`. */
export const SCHEMA_REF_PREFIX = "#/components/schemas/";

/** The prefix of a reference to a constant component, e.g. `#/components/x-constants/MAX_LEVEL`. */
export const CONSTANT_REF_PREFIX = "#/components/x-constants/";

/** A reference to a schema component. */
export type SchemaRef = `${typeof SCHEMA_REF_PREFIX}${string}`;

/** A reference to a constant component. */
export type ConstantRef = `${typeof CONSTANT_REF_PREFIX}${string}`;

/** A primitive JSON Schema type, as used by the `type` keyword. */
export type PrimitiveType = "array" | "boolean" | "integer" | "number" | "object" | "string";

/** An OpenAPI External Documentation object; generated as a `@see` tag. */
export interface ExternalDocumentation {
  readonly url: string;
  readonly description?: string;
}

/** Keywords that document a schema or constant, rather than validate it. */
export interface Annotations {
  /** A short label; used to name tuple items (`prefixItems` and `items`). */
  readonly title?: string;

  /**
   * A CommonMark description, printed in the generated doc comment. Paragraphs are separated by an empty line; text
   * isn't wrapped, since generated code is run through the formatter.
   *
   * When the schema is `deprecated`, this describes why, and is printed as the `@deprecated` tag.
   */
  readonly description?: string;

  /** Whether the property or definition is deprecated; printed as a `@deprecated` tag. */
  readonly deprecated?: boolean;

  /** Printed as a `@see` tag. */
  readonly externalDocs?: ExternalDocumentation;

  /** Extension: printed as a `@remarks` tag. */
  readonly "x-remarks"?: string;
}

/** The OpenAPI discriminator of a `oneOf` or `anyOf` whose options are objects told apart by a property. */
export interface Discriminator {
  readonly propertyName: string;
}

/**
 * Extension: custom error messages, keyed by the keyword whose check they replace (`anyOf`, `oneOf`, `allOf`, or
 * `uniqueItems`); each value is the name of a message in the revision's `components["x-messages"]`.
 */
export type SchemaMessages = Readonly<Partial<Record<"allOf" | "anyOf" | "oneOf" | "uniqueItems", string>>>;

/** An OpenAPI Schema object, limited to the keywords the generators support. */
export interface SchemaObject extends Annotations {
  /**
   * A reference to another schema component. Other keywords next to it apply on top of the referenced schema; besides
   * annotations, only number bounds are supported, which make a number schema extending the referenced one.
   */
  readonly $ref?: SchemaRef;

  /**
   * The type of the value; a type of `[T, "null"]` also allows `null`. A type of `"null"` alone is only supported as an
   * option of a `oneOf` or `anyOf`, making the other options nullable.
   */
  readonly type?: PrimitiveType | "null" | readonly [PrimitiveType, "null"];

  /** The only allowed value; generated as a literal. */
  readonly const?: boolean | number | string;

  /** The allowed string values; may include `null` if the type does. */
  readonly enum?: readonly (string | null)[];

  /** A string format; only `date-time` (an ISO-8601 timestamp, with an offset) is supported. */
  readonly format?: "date-time";

  /** The inclusive minimum of a number. */
  readonly minimum?: number;

  /** The inclusive maximum of a number. */
  readonly maximum?: number;

  /** The schema of the array's items; with `prefixItems`, the schema of any items after them. */
  readonly items?: SchemaObject;

  /** The schemas of a tuple's leading items; `minItems` must match their count, so each is required. */
  readonly prefixItems?: readonly SchemaObject[];

  /** The minimum number of items in an array; only used with `prefixItems`. */
  readonly minItems?: number;

  /** Whether the array's items must be unique; only supported for tuples. */
  readonly uniqueItems?: boolean;

  /** The properties of an object, in the order they're generated. */
  readonly properties?: Readonly<Record<string, SchemaObject>>;

  /** The names of the object properties that are required; all others are optional. */
  readonly required?: readonly string[];

  /**
   * Schemas the value must all match. When each schema is a reference to an object, besides an optional object schema
   * at the end, this makes an object extending those referenced; otherwise it's an intersection.
   */
  readonly allOf?: readonly SchemaObject[];

  /** Schemas the value must match one of; a `{ type: "null" }` option makes the others nullable. */
  readonly anyOf?: readonly SchemaObject[];

  /** Schemas the value must match exactly one of; a `{ type: "null" }` option makes the others nullable. */
  readonly oneOf?: readonly SchemaObject[];

  /** Tells the objects of a `oneOf` or `anyOf` apart by a property with a `const` value in each. */
  readonly discriminator?: Discriminator;

  /** Only `{}` is supported, i.e. a value that can never be present; used for mutually exclusive optional properties. */
  readonly not?: Readonly<Record<string, never>>;

  /**
   * Extension: a reference to an object schema; this schema has all its properties (including inherited ones) as
   * optional, which are filled in when the document is built.
   */
  readonly "x-partial-of"?: SchemaRef;

  /** Extension: a reference to the constant that `minimum` takes its value from; filled in when the document is built. */
  readonly "x-minimum-ref"?: ConstantRef;

  /** Extension: a reference to the constant that `maximum` takes its value from; filled in when the document is built. */
  readonly "x-maximum-ref"?: ConstantRef;

  /**
   * Extension: brands the string with the name of its component so a plain `string` can't be mistaken for it; only
   * allowed for a component's top-level schema.
   */
  readonly "x-brand"?: boolean;

  /** Extension: whether surrounding whitespace is trimmed from a string before it's validated. */
  readonly "x-trim"?: boolean;

  /**
   * Extension: the value is a JavaScript object of the given class, rather than JSON; only `Date` is supported, which
   * should be paired with `type: "string"` and `format: "date-time"`, as that's how it's serialized.
   */
  readonly "x-js-type"?: "Date";

  /** Extension: custom error messages. */
  readonly "x-messages"?: SchemaMessages;

  /** Extension: whether runtime schema libraries should export an `is<Name>` type guard for a component. */
  readonly "x-type-guard"?: boolean;

  /**
   * Extension: the component isn't exported by generated packages; references to it are generated as a copy of its
   * schema instead.
   */
  readonly "x-inline"?: boolean;

  /** Extension: the module (file) a component is generated into; set when the document is built. */
  readonly "x-module"?: string;
}

/** Extension: a named constant value, exported by generated packages. */
export interface ConstantObject extends Annotations {
  /** The constant's value. */
  readonly const: number | string;

  /** A schema component used to annotate the constant's type. */
  readonly $ref?: SchemaRef;

  /** Extension: the module (file) the constant is generated into; set when the document is built. */
  readonly "x-module"?: string;
}

/** The components of a module, as written in `src/<revision>/<module>.ts`. */
export interface ModuleComponents {
  readonly schemas?: Readonly<Record<string, SchemaObject>>;

  /** Extension: named constants. */
  readonly "x-constants"?: Readonly<Record<string, ConstantObject>>;
}

/** A module of a revision, generated into its own file; a fragment of the revision's OpenAPI document. */
export interface ModuleDefinition {
  readonly components: ModuleComponents;
}

/** An OpenAPI Info object. */
export interface Info {
  readonly title: string;

  /** The WaniKani API revision, e.g. `20170710`; also used to name the revision's folder, e.g. `v20170710`. */
  readonly version: string;

  readonly summary?: string;
  readonly description?: string;
}

/** An OpenAPI Server object. */
export interface Server {
  readonly url: string;
  readonly description?: string;
}

/** The components of an OpenAPI document. */
export interface Components extends ModuleComponents {
  /**
   * Extension: custom error messages used by schemas, keyed by name, with their default (English) text. Runtime schema
   * libraries implement each message in their `lang` folder, exported under the same name.
   */
  readonly "x-messages"?: Readonly<Record<string, string>>;
}

/** An OpenAPI 3.1 document describing a revision of the WaniKani API. */
export interface OpenApiDocument {
  readonly openapi: "3.1.1";
  readonly info: Info;
  readonly externalDocs?: ExternalDocumentation;
  readonly servers?: readonly Server[];
  readonly components: Components;
}

/** The definition of a revision, as written in `src/<revision>/index.ts`. */
export interface RevisionDefinition extends Omit<OpenApiDocument, "components"> {
  /** Components shared by the revision, i.e. its custom error messages; schemas and constants belong in modules. */
  readonly components?: Pick<Components, "x-messages">;

  /** Extension: the revision's modules, keyed by the file name they're generated into, without an extension. */
  readonly "x-modules": Readonly<Record<string, ModuleDefinition>>;
}

/**
 * Gets the component name of a reference.
 *
 * @param ref A reference to a schema or constant component
 * @returns The component name
 */
export function refName(ref: string): string {
  return ref.slice(ref.lastIndexOf("/") + 1);
}
