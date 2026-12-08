// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

/* oxlint-disable unicorn/prefer-export-from -- Aliases are declared, rather than re-exported, so they're documented */

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as z from "zod/mini";
import { MAX_SRS_STAGE } from "@bachman-dev/wanikani-api-types/v20170710";

import { BaseCollection, BaseResource, CollectionParameters, DatableString, SafeInteger } from "./base.js";

export { MIN_SRS_STAGE, MAX_SRS_REVIEW_STAGE, MAX_SRS_STAGE } from "@bachman-dev/wanikani-api-types/v20170710";

/** A valid WaniKani Spaced Repetition System (SRS) Stage Number, based on the known SRS' on WaniKani and its API. */
export type SpacedRepetitionSystemStageNumber = Types.SpacedRepetitionSystemStageNumber;
export const SpacedRepetitionSystemStageNumber = z.toZod<Types.SpacedRepetitionSystemStageNumber>()(
  SafeInteger.check(z.maximum(MAX_SRS_STAGE)),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSpacedRepetitionSystemStageNumber(value: unknown): value is SpacedRepetitionSystemStageNumber {
  return z.validate(SpacedRepetitionSystemStageNumber, value);
}

/**
 * An individual Spaced Repetition System (SRS) Stage.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#spaced-repetition-systems}
 */
export type SpacedRepetitionSystemStage = Types.SpacedRepetitionSystemStage;
export const SpacedRepetitionSystemStage = z.toZod<Types.SpacedRepetitionSystemStage>()(
  z.object({
    /** The length of time added to the time of review registration, adjusted to the beginning of the hour. */
    interval: z.nullable(SafeInteger),
    /** Unit of time. Can be the following: `milliseconds`, `seconds`, `minutes`, `hours`, `days`, and `weeks`. */
    interval_unit: z.nullable(z.enum(["days", "hours", "milliseconds", "minutes", "seconds", "weeks"])),
    /** The position of the stage within the continuous order. */
    position: SpacedRepetitionSystemStageNumber,
  }),
);

/**
 * Available spaced repetition systems used for calculating `srs_stage` changes to Assignments and Reviews. Has
 * relationship with Subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#spaced-repetition-systems}
 */
export type SpacedRepetitionSystem = Types.SpacedRepetitionSystem;
export const SpacedRepetitionSystem = z.toZod<Types.SpacedRepetitionSystem>()(
  z.object({
    ...BaseResource.shape,
    /** Data for the return Spaced Repetition System. */
    data: z.object({
      /** `position` of the burning stage. */
      burning_stage_position: SpacedRepetitionSystemStageNumber,
      /** Timestamp when the `spaced_repetition_system` was created. */
      created_at: DatableString,
      /** Details about the spaced repetition system. */
      description: z.string(),
      /** The name of the spaced repetition system. */
      name: z.string(),
      /** `position` of the passing stage. */
      passing_stage_position: SpacedRepetitionSystemStageNumber,
      /** A collection of stages. */
      stages: z.array(SpacedRepetitionSystemStage),
      /** `position` of the starting stage. */
      starting_stage_position: SpacedRepetitionSystemStageNumber,
      /** `position` of the unlocking stage. */
      unlocking_stage_position: SpacedRepetitionSystemStageNumber,
    }),
    /** A unique number identifying the Spaced Repetition System. */
    id: SafeInteger,
    /** The kind of object returned. */
    object: z.literal("spaced_repetition_system"),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSpacedRepetitionSystem(value: unknown): value is SpacedRepetitionSystem {
  return z.validate(SpacedRepetitionSystem, value);
}

/**
 * A collection of Spaced Repetition Systems returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-spaced-repetition-systems}
 */
export type SpacedRepetitionSystemCollection = Types.SpacedRepetitionSystemCollection;
export const SpacedRepetitionSystemCollection = z.toZod<Types.SpacedRepetitionSystemCollection>()(
  z.object({
    ...BaseCollection.shape,
    /** An array of returned Spaced Repetition Systems. */
    data: z.array(SpacedRepetitionSystem),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSpacedRepetitionSystemCollection(value: unknown): value is SpacedRepetitionSystemCollection {
  return z.validate(SpacedRepetitionSystemCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Spaced Repetition System Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-spaced-repetition-systems}
 */
export type SpacedRepetitionSystemParameters = Types.SpacedRepetitionSystemParameters;
export const SpacedRepetitionSystemParameters = CollectionParameters;
