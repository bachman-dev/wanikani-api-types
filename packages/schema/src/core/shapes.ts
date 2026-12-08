import type { SchemaObject } from "./openapi.js";

/** A bound of a number, and the constant it's taken from, if any. */
export interface Bound {
  readonly value: number;

  /** The name of the constant the bound is taken from; printed by name when the target supports it. */
  readonly constant?: string;
}

/** An object property. */
export interface Property {
  readonly key: string;

  /** The property's schema, whose annotations document the property. */
  readonly schema: SchemaObject;

  /** Whether the property is optional, i.e. not listed in `required`. */
  readonly optional: boolean;
}

/** A tuple item. */
export interface TupleItem {
  /** The item's label, from its `title`. */
  readonly label?: string;
  readonly schema: SchemaObject;
}

/** A reference to another schema component. */
export interface RefShape {
  readonly kind: "$ref";

  /** The referenced component; references to an alias are followed to the component it names. */
  readonly name: string;

  /** The referenced component's schema. */
  readonly schema: SchemaObject;

  /** Whether the component isn't exported (`x-inline`), so its schema should be generated in place of a reference. */
  readonly inline: boolean;
}

/** An object whose properties are those of another object component, all optional (`x-partial-of`). */
export interface PartialShape {
  readonly kind: "partial";

  /** The object component the properties are taken from. */
  readonly source: string;

  /** The properties, including inherited ones, in the order they're generated; all optional. */
  readonly properties: readonly Property[];
}

/** A JavaScript `Date` object (`x-js-type: Date`). */
export interface DateShape {
  readonly kind: "date";
}

/** A value that may never be present (`not: {}`). */
export interface NotShape {
  readonly kind: "not";
}

/** A single allowed value (`const`). */
export interface ConstShape {
  readonly kind: "const";
  readonly value: boolean | number | string;
}

/** A value that may also be `null` (`type: [T, "null"]`, or a `{ type: "null" }` option of a `oneOf` or `anyOf`). */
export interface NullableShape {
  readonly kind: "nullable";

  /** The schema of the value when it isn't `null`. */
  readonly schema: SchemaObject;
}

/** One of a list of strings (`enum`). */
export interface EnumShape {
  readonly kind: "enum";
  readonly values: readonly [string, ...string[]];
}

/** A union (`oneOf` or `anyOf`), discriminated by a property if there's a `discriminator`. */
export interface UnionShape {
  readonly kind: "anyOf" | "oneOf";
  readonly schemas: readonly SchemaObject[];

  /** The `discriminator.propertyName`, if any. */
  readonly discriminator?: string;

  /** The name of the custom message used when no option matches, if any. */
  readonly message?: string;
}

/** An intersection (`allOf`) that isn't an object extending other objects. */
export interface AllOfShape {
  readonly kind: "allOf";
  readonly schemas: readonly SchemaObject[];

  /** The name of the custom message used when the options can't be merged, if any. */
  readonly message?: string;
}

/** An object with known properties, optionally extending object components (`allOf` of references and an object). */
export interface ObjectShape {
  readonly kind: "object";

  /** The object components extended, in order. */
  readonly extends: readonly string[];

  /** The object's own properties, in order. */
  readonly properties: readonly Property[];
}

export interface StringShape {
  readonly kind: "string";
  readonly format?: "date-time";

  /** Whether surrounding whitespace is trimmed before validating (`x-trim`). */
  readonly trim: boolean;

  /** Whether the string is branded with its component's name (`x-brand`). */
  readonly brand: boolean;
}

/** A number (`type: number`), integer (`type: integer`), or number extending another number component (`$ref`). */
export interface NumberShape {
  readonly kind: "number";

  /** Whether the number must be a (safe) integer. */
  readonly integer: boolean;

  /** The number component this one extends, inheriting its checks. */
  readonly base?: string;

  readonly minimum?: Bound;
  readonly maximum?: Bound;
}

export interface BooleanShape {
  readonly kind: "boolean";
}

export interface ArrayShape {
  readonly kind: "array";
  readonly items: SchemaObject;
}

/** A tuple (`prefixItems`), optionally followed by any number of `items`. */
export interface TupleShape {
  readonly kind: "tuple";
  readonly prefixItems: readonly TupleItem[];
  readonly items?: TupleItem;

  /** Set when all items must be unique (`uniqueItems`), with the name of the custom message used if they aren't. */
  readonly unique?: { readonly message?: string };
}

/**
 * The shape of a schema object: what it describes, named after the keywords that describe it. Generators render each
 * kind of shape.
 */
export type Shape =
  | AllOfShape
  | ArrayShape
  | BooleanShape
  | ConstShape
  | DateShape
  | EnumShape
  | NotShape
  | NullableShape
  | NumberShape
  | ObjectShape
  | PartialShape
  | RefShape
  | StringShape
  | TupleShape
  | UnionShape;
