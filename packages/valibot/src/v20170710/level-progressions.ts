// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

/* oxlint-disable unicorn/prefer-export-from -- Aliases are declared, rather than re-exported, so they're documented */

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";

import { BaseCollection, BaseResource, CollectionParameters, DatableString, Level, SafeInteger } from "./base.js";

/**
 * Level progressions contain information about a user's progress through the WaniKani levels.
 *
 * A level progression is created when a user has met the prerequisites for leveling up, which are:
 *
 * - Reach a 90% passing rate on assignments for a user's current level with a `subject_type` of `kanji`. Passed
 *   assignments have `data.passed` equal to `true` and a `data.passed_at` that's in the past.
 * - Have access to the level. Under `/user`, the `data.level` must be less than or equal to
 *   `data.subscription.max_level_granted`.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#level-progressions}
 */
export type LevelProgression = Types.LevelProgression;
export const LevelProgression = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned level progression. */
      data: v.object({
        /** Timestamp when the user abandons the level. This is primarily used when the user initiates a reset. */
        abandoned_at: v.nullable(DatableString),
        /** Timestamp when the user burns 100% of the assignments belonging to the associated subject's level. */
        completed_at: v.nullable(DatableString),
        /** Timestamp when the level progression is created. */
        created_at: DatableString,
        /** The level of the progression, with possible values from `1` to `60`. */
        level: Level,
        /**
         * Timestamp, in ISO-8601 format, when the user passes at least 90% of the assignments with a type of `kanji`
         * belonging to the associated subject's level.
         */
        passed_at: v.nullable(DatableString),
        /** Timestamp when the user starts their first lesson of a subject belonging to the level. */
        started_at: v.nullable(DatableString),
        /** Timestamp when the user can access lessons and reviews for the `level`. */
        unlocked_at: v.nullable(DatableString),
      }),
      /** A unique number identifying the level progression. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("level_progression"),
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
export function isLevelProgression(value: unknown): value is LevelProgression {
  return v.is(LevelProgression, value);
}

/**
 * A collection of level progressions returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-level-progressions}
 */
export type LevelProgressionCollection = Types.LevelProgressionCollection;
export const LevelProgressionCollection = v.object(
  v.entriesFromObjects([
    BaseCollection,
    v.object({
      /** An array of returned level progressions. */
      data: v.array(LevelProgression),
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
export function isLevelProgressionCollection(value: unknown): value is LevelProgressionCollection {
  return v.is(LevelProgressionCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Level Progression Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-level-progressions}
 */
export type LevelProgressionParameters = Types.LevelProgressionParameters;
export const LevelProgressionParameters = CollectionParameters;
