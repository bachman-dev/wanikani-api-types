// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";
import { MAX_LEVEL, MIN_LEVEL } from "@bachman-dev/wanikani-api-types/v20170710";

import * as m from "./lang/index.js";

export { API_REVISION, MIN_LEVEL, MAX_LEVEL } from "@bachman-dev/wanikani-api-types/v20170710";

/**
 * All known WaniKani API revisions, created when breaking changes are introduced to the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#revisions-aka-versioning}
 */
export type ApiRevision = Types.ApiRevision;
export const ApiRevision = v.literal("20170710");

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isApiRevision(value: unknown): value is ApiRevision {
  return v.is(ApiRevision, value);
}

/** Items with this type will have their number validated as a safe integer >= 0. */
export type SafeInteger = Types.SafeInteger;
export const SafeInteger = v.pipe(v.number(), v.safeInteger(), v.minValue(0));

/**
 * A `string` sent to/returned from the WaniKani API that can be converted into a JavaScript `Date` object.
 *
 * @remarks
 *   This is a branded type. A `string` can be narrowed to it by validating it with one of the schema library packages
 *   (e.g. `@bachman-dev/wanikani-api-valibot`), or by using a type assertion if it's known to be valid.
 */
export type DatableString = Types.DatableString;
export const DatableString = v.pipe(
  v.string(),
  v.trim(),
  v.isoTimestamp(),
  // oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- Validated above
  v.transform((input) => input as DatableString),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isDatableString(value: unknown): value is DatableString {
  return v.is(DatableString, value);
}

/** A number representing a level in WaniKani, from `1` to `60`. */
export type Level = Types.Level;
export const Level = v.pipe(SafeInteger, v.minValue(MIN_LEVEL), v.maxValue(MAX_LEVEL));

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isLevel(value: unknown): value is Level {
  return v.is(Level, value);
}

/**
 * The common properties across all Resources from the WaniKani API.
 *
 * @remarks
 *   This is a partial interface; most use cases involve using a reource that extends it.
 * @see {@link https://docs.api.wanikani.com/20170710/#response-structure}
 */
export type BaseResource = Types.BaseResource;
export const BaseResource = v.object({
  /** For a resource, this is the last time that particular resource was updated. */
  data_updated_at: DatableString,
  /** The URL of the requested resource. */
  url: v.string(),
});

/**
 * The common properties across all Collection items from the WaniKani API.
 *
 * @remarks
 *   This is a partial interface; most use cases involve using a reource that extends it.
 * @see {@link https://docs.api.wanikani.com/20170710/#response-structure}
 */
export type BaseCollection = Types.BaseCollection;
export const BaseCollection = v.object({
  /**
   * For collections, this is the timestamp of the most recently updated resource in the specified scope and is not
   * limited by pagination. If no items were returned for the specified scope, then this will be `null`.
   */
  data_updated_at: v.nullable(DatableString),
  /** The kind of object returned. */
  object: v.literal("collection"),
  /** Pagination Info for the collection. */
  pages: v.object({
    /** The URL of the next page of results. If there are no more results, the value is `null`. */
    next_url: v.nullable(v.string()),
    /** Maximum number of items delivered per page for this collection. */
    per_page: SafeInteger,
    /**
     * The URL of the previous page of results. If there are no results at all or no previous page to go to, the value
     * is `null`.
     */
    previous_url: v.nullable(v.string()),
  }),
  /** The total number of items in the collection. */
  total_count: SafeInteger,
  /** The URL of the request. For collections, that will contain all the filters and options you've passed to the API. */
  url: v.string(),
});

/** Query string parameters that can be sent to any WaniKani API collection endpoint. */
export type CollectionParameters = Types.CollectionParameters;
export const CollectionParameters = v.object({
  /** Only resources where `data.id` matches one of the array values are returned. */
  ids: v.exactOptional(v.array(SafeInteger)),
  /**
   * Get a collection's next page containing `pages.per_page` resources after the given ID.
   *
   * This will take precedence over `page_before_id` if both are specified.
   */
  page_after_id: v.exactOptional(SafeInteger),
  /**
   * Get a collection's previous page containing `pages.per_page` resources before the given ID.
   *
   * The `page_after_id` parameter takes precedence over this if it is specified alongside this parameter.
   */
  page_before_id: v.exactOptional(SafeInteger),
  /** Only resources updated after this time are returned. */
  updated_after: v.exactOptional(v.union([DatableString, v.date()], m.dateUnion)),
});

/**
 * The common properties across all Reports from the WaniKani API
 *
 * @remarks
 *   This is a partial interface; most use cases involve using a reource that extends it.
 * @see {@link https://docs.api.wanikani.com/20170710/#response-structure}
 */
export type BaseReport = Types.BaseReport;
export const BaseReport = v.object({
  /** The last time the report was updated. */
  data_updated_at: DatableString,
  /** The kind of object returned. */
  object: v.literal("report"),
  /** The URL of the requested report. */
  url: v.string(),
});

/** An error response returned by the WaniKani API. */
export type ApiError = Types.ApiError;
export const ApiError = v.object({
  /** An HTTP status code indicating the type of error. */
  code: SafeInteger,
  /** A message string that describes the error. */
  error: v.string(),
});

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isApiError(value: unknown): value is ApiError {
  return v.is(ApiError, value);
}
