// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as z from "zod/mini";
import { MAX_LEVEL, MIN_LEVEL } from "@bachman-dev/wanikani-api-types/v20170710";

import * as m from "./lang/index.js";

export { API_REVISION, MIN_LEVEL, MAX_LEVEL } from "@bachman-dev/wanikani-api-types/v20170710";

/**
 * All known WaniKani API revisions, created when breaking changes are introduced to the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#revisions-aka-versioning}
 */
export type ApiRevision = Types.ApiRevision;
export const ApiRevision = z.toZod<Types.ApiRevision>()(z.literal("20170710"));

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isApiRevision(value: unknown): value is ApiRevision {
  return z.validate(ApiRevision, value);
}

/** Items with this type will have their number validated as a safe integer >= 0. */
export type SafeInteger = Types.SafeInteger;
// oxlint-disable-next-line typescript/consistent-type-assertions -- `number & {}` is identical to `number` at runtime
export const SafeInteger = z.number().check(z.int(), z.minimum(0)) as z.ZodMiniType<Types.SafeInteger>;

/**
 * A `string` sent to/returned from the WaniKani API that can be converted into a JavaScript `Date` object.
 *
 * @remarks
 *   This is a branded type. A `string` can be narrowed to it by validating it with one of the schema library packages
 *   (e.g. `@bachman-dev/wanikani-api-valibot`), or by using a type assertion if it's known to be valid.
 */
export type DatableString = Types.DatableString;
export const DatableString = z.toZod<Types.DatableString>()(
  z.pipe(
    z.pipe(z.string().check(z.trim()), z.iso.datetime({ offset: true })),
    // oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- Validated above
    z.transform((value) => value as DatableString),
  ),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isDatableString(value: unknown): value is DatableString {
  return z.validate(DatableString, value);
}

/** A number representing a level in WaniKani, from `1` to `60`. */
export type Level = Types.Level;
export const Level = z.toZod<Types.Level>()(SafeInteger.check(z.minimum(MIN_LEVEL), z.maximum(MAX_LEVEL)));

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isLevel(value: unknown): value is Level {
  return z.validate(Level, value);
}

/**
 * The common properties across all Resources from the WaniKani API.
 *
 * @remarks
 *   This is a partial interface; most use cases involve using a reource that extends it.
 * @see {@link https://docs.api.wanikani.com/20170710/#response-structure}
 */
export type BaseResource = Types.BaseResource;
export const BaseResource = z.toZod<Types.BaseResource>()(
  z.object({
    /** For a resource, this is the last time that particular resource was updated. */
    data_updated_at: DatableString,
    /** The URL of the requested resource. */
    url: z.string(),
  }),
);

/**
 * The common properties across all Collection items from the WaniKani API.
 *
 * @remarks
 *   This is a partial interface; most use cases involve using a reource that extends it.
 * @see {@link https://docs.api.wanikani.com/20170710/#response-structure}
 */
export type BaseCollection = Types.BaseCollection;
export const BaseCollection = z.toZod<Types.BaseCollection>()(
  z.object({
    /**
     * For collections, this is the timestamp of the most recently updated resource in the specified scope and is not
     * limited by pagination. If no items were returned for the specified scope, then this will be `null`.
     */
    data_updated_at: z.nullable(DatableString),
    /** The kind of object returned. */
    object: z.literal("collection"),
    /** Pagination Info for the collection. */
    pages: z.object({
      /** The URL of the next page of results. If there are no more results, the value is `null`. */
      next_url: z.nullable(z.string()),
      /** Maximum number of items delivered per page for this collection. */
      per_page: SafeInteger,
      /**
       * The URL of the previous page of results. If there are no results at all or no previous page to go to, the value
       * is `null`.
       */
      previous_url: z.nullable(z.string()),
    }),
    /** The total number of items in the collection. */
    total_count: SafeInteger,
    /** The URL of the request. For collections, that will contain all the filters and options you've passed to the API. */
    url: z.string(),
  }),
);

/** Query string parameters that can be sent to any WaniKani API collection endpoint. */
export type CollectionParameters = Types.CollectionParameters;
export const CollectionParameters = z.toZod<Types.CollectionParameters>()(
  z.object({
    /** Only resources where `data.id` matches one of the array values are returned. */
    ids: z.exactOptional(z.array(SafeInteger)),
    /**
     * Get a collection's next page containing `pages.per_page` resources after the given ID.
     *
     * This will take precedence over `page_before_id` if both are specified.
     */
    page_after_id: z.exactOptional(SafeInteger),
    /**
     * Get a collection's previous page containing `pages.per_page` resources before the given ID.
     *
     * The `page_after_id` parameter takes precedence over this if it is specified alongside this parameter.
     */
    page_before_id: z.exactOptional(SafeInteger),
    /** Only resources updated after this time are returned. */
    updated_after: z.exactOptional(z.union([DatableString, z.date()], { error: m.dateUnion })),
  }),
);

/**
 * The common properties across all Reports from the WaniKani API
 *
 * @remarks
 *   This is a partial interface; most use cases involve using a reource that extends it.
 * @see {@link https://docs.api.wanikani.com/20170710/#response-structure}
 */
export type BaseReport = Types.BaseReport;
export const BaseReport = z.toZod<Types.BaseReport>()(
  z.object({
    /** The last time the report was updated. */
    data_updated_at: DatableString,
    /** The kind of object returned. */
    object: z.literal("report"),
    /** The URL of the requested report. */
    url: z.string(),
  }),
);

/** An error response returned by the WaniKani API. */
export type ApiError = Types.ApiError;
export const ApiError = z.toZod<Types.ApiError>()(
  z.object({
    /** An HTTP status code indicating the type of error. */
    code: SafeInteger,
    /** A message string that describes the error. */
    error: z.string(),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isApiError(value: unknown): value is ApiError {
  return z.validate(ApiError, value);
}
