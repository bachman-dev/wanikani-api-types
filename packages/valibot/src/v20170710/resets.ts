// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

/* oxlint-disable unicorn/prefer-export-from -- Aliases are declared, rather than re-exported, so they're documented */

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";

import { BaseCollection, BaseResource, CollectionParameters, DatableString, Level, SafeInteger } from "./base.js";

/**
 * Users can reset their progress back to any level at or below their current level. When they reset to a particular
 * level, all of the assignments and review_statistics at that level or higher are set back to their default state.
 *
 * Resets contain information about when those resets happen, the starting level, and the target level.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#resets}
 */
export type Reset = Types.Reset;
export const Reset = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned reset. */
      data: v.object({
        /** Timestamp when the user confirmed the reset. */
        confirmed_at: v.nullable(DatableString),
        /** Timestamp when the reset was created. */
        created_at: DatableString,
        /** The user's level before the reset, from `1` to `60`. */
        original_level: Level,
        /** The user's level after the reset, from `1` to `60`. It must be less than or equal to `original_level`. */
        target_level: Level,
      }),
      /** A unique number identifying the reset. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("reset"),
    }),
  ]),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isReset(value: unknown): value is Reset {
  return v.is(Reset, value);
}

/**
 * A collection of resets returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-resets}
 */
export type ResetCollection = Types.ResetCollection;
export const ResetCollection = v.object(
  v.entriesFromObjects([
    BaseCollection,
    v.object({
      /** An array of returned resets. */
      data: v.array(Reset),
    }),
  ]),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isResetCollection(value: unknown): value is ResetCollection {
  return v.is(ResetCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Reset Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-resets}
 */
export type ResetParameters = Types.ResetParameters;
export const ResetParameters = CollectionParameters;
