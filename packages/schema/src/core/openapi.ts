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

/** The prefix of a reference to a parameter component, e.g. `#/components/parameters/ResourceId`. */
export const PARAMETER_REF_PREFIX = "#/components/parameters/";

/** The prefix of a reference to a header component, e.g. `#/components/headers/ETag`. */
export const HEADER_REF_PREFIX = "#/components/headers/";

/** The prefix of a reference to a response component, e.g. `#/components/responses/NotFound`. */
export const RESPONSE_REF_PREFIX = "#/components/responses/";

/** The HTTP methods of the operations a path can have. */
export const HTTP_METHODS = ["get", "post", "put"] as const;

/** A reference to a schema component. */
export type SchemaRef = `${typeof SCHEMA_REF_PREFIX}${string}`;

/** A reference to a constant component. */
export type ConstantRef = `${typeof CONSTANT_REF_PREFIX}${string}`;

/** A reference to a parameter component. */
export interface ParameterRef {
  readonly $ref: `${typeof PARAMETER_REF_PREFIX}${string}`;
}

/** A reference to a header component. */
export interface HeaderRef {
  readonly $ref: `${typeof HEADER_REF_PREFIX}${string}`;
}

/** A reference to a response component. */
export interface ResponseRef {
  readonly $ref: `${typeof RESPONSE_REF_PREFIX}${string}`;
}

/** An HTTP method an operation can use. */
export type HttpMethod = (typeof HTTP_METHODS)[number];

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
  /** The property each option has, with a different `const` value in each. */
  readonly propertyName: string;

  /**
   * The option for each value of the property, when every option is a reference to a component; lets other OpenAPI
   * tools tell the options apart.
   */
  readonly mapping?: Readonly<Record<string, SchemaRef>>;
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

  /**
   * Extension: a boolean query parameter that's sent without a value when `true` (e.g. `?in_review`), and left out when
   * `false`; built into the parameter's `allowEmptyValue`.
   */
  readonly "x-empty-value"?: boolean;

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

  /**
   * Extension: a schema component used to annotate the constant's type. It isn't a `$ref`, which other OpenAPI tools
   * would resolve, replacing the constant with the schema.
   */
  readonly "x-type-ref"?: SchemaRef;

  /** Extension: the module (file) the constant is generated into; set when the document is built. */
  readonly "x-module"?: string;
}

/** An OpenAPI Parameter object; parameters are sent as a query string, path segment, or header. */
export interface ParameterObject {
  readonly name: string;
  readonly in: "header" | "path" | "query";
  readonly description?: string;

  /** Whether the parameter must be sent; path parameters are always required. */
  readonly required?: boolean;

  readonly deprecated?: boolean;

  /** Whether a query parameter can be sent without a value; see `x-empty-value`. */
  readonly allowEmptyValue?: boolean;

  /** How the value is serialized; arrays in a query string use `form` without `explode`, i.e. comma-separated. */
  readonly style?: "form" | "simple";

  readonly explode?: boolean;
  readonly schema: SchemaObject;
}

/** An OpenAPI Header object, describing a response header. */
export interface HeaderObject {
  readonly description?: string;
  readonly required?: boolean;
  readonly deprecated?: boolean;
  readonly schema: SchemaObject;
}

/** An OpenAPI Media Type object. */
export interface MediaTypeObject {
  readonly schema: SchemaObject;
}

/** The content of a request or response body, by media type; the WaniKani API only uses JSON. */
export interface Content {
  readonly "application/json": MediaTypeObject;
}

/** An OpenAPI Request Body object. */
export interface RequestBodyObject {
  readonly description?: string;
  readonly required?: boolean;
  readonly content: Content;
}

/** An OpenAPI Response object. */
export interface ResponseObject {
  readonly description: string;
  readonly headers?: Readonly<Record<string, HeaderObject | HeaderRef>>;
  readonly content?: Content;
}

/** The responses of an operation, keyed by HTTP status code, or `default` for any other. */
export type Responses = Readonly<Record<string, ResponseObject | ResponseRef>>;

/** A list of security schemes, keyed by name, that together authorize a request; scopes aren't used. */
export type SecurityRequirement = Readonly<Record<string, readonly []>>;

/** An OpenAPI Operation object: an HTTP method of a path. */
export interface OperationObject {
  /** A unique name for the operation, e.g. `getAssignments`. */
  readonly operationId: string;

  /** The tags the operation is grouped under, each defined in the document's `tags`. */
  readonly tags?: readonly string[];

  readonly summary?: string;
  readonly description?: string;
  readonly deprecated?: boolean;
  readonly externalDocs?: ExternalDocumentation;
  readonly parameters?: readonly (ParameterObject | ParameterRef)[];

  /**
   * Extension: a reference to an object schema whose properties are the operation's query parameters; each property is
   * added to `parameters` when the document is built, with arrays serialized as comma-separated values.
   */
  readonly "x-query"?: SchemaRef;

  readonly requestBody?: RequestBodyObject;
  readonly responses: Responses;

  /** The security requirements of the operation, replacing the document's. */
  readonly security?: readonly SecurityRequirement[];
}

/** An OpenAPI Path Item object: the operations of a path, by HTTP method. */
export interface PathItemObject extends Readonly<Partial<Record<HttpMethod, OperationObject>>> {
  readonly summary?: string;
  readonly description?: string;

  /** Parameters shared by each of the path's operations. */
  readonly parameters?: readonly (ParameterObject | ParameterRef)[];

  /** Extension: the module the path was written in; set when the document is built. */
  readonly "x-module"?: string;
}

/** The paths of an API, relative to its server URL; a path parameter is written in braces, e.g. `/subjects/{id}`. */
export type Paths = Readonly<Record<`/${string}`, PathItemObject>>;

/** An OpenAPI Security Scheme object; the WaniKani API uses a token sent as a bearer token. */
export interface SecuritySchemeObject {
  readonly type: "http";
  readonly scheme: "bearer";
  readonly description?: string;
}

/** An OpenAPI Tag object, grouping operations. */
export interface TagObject {
  readonly name: string;
  readonly description?: string;
  readonly externalDocs?: ExternalDocumentation;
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

  /** The API paths of the module's resources. */
  readonly paths?: Paths;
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
  readonly parameters?: Readonly<Record<string, ParameterObject>>;
  readonly headers?: Readonly<Record<string, HeaderObject>>;
  readonly responses?: Readonly<Record<string, ResponseObject>>;
  readonly securitySchemes?: Readonly<Record<string, SecuritySchemeObject>>;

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

  /** The security requirements of every operation, unless an operation has its own. */
  readonly security?: readonly SecurityRequirement[];

  readonly tags?: readonly TagObject[];
  readonly paths?: Paths;
  readonly components: Components;
}

/** The definition of a revision, as written in `src/<revision>/index.ts`. */
export interface RevisionDefinition extends Omit<OpenApiDocument, "components" | "paths"> {
  /**
   * Components shared by the revision: its custom error messages, and the parameters, headers, responses and security
   * schemes shared by paths. Schemas, constants and paths belong in modules.
   */
  readonly components?: Omit<Components, keyof ModuleComponents>;

  /** Extension: the revision's modules, keyed by the file name they're generated into, without an extension. */
  readonly "x-modules": Readonly<Record<string, ModuleDefinition>>;
}

/**
 * Gets the component name of a reference.
 *
 * @param ref A reference to a component
 * @returns The component name
 */
export function refName(ref: string): string {
  return ref.slice(ref.lastIndexOf("/") + 1);
}
