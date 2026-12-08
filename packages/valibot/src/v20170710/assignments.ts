// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";

import * as m from "./lang/index.js";
import { BaseCollection, BaseResource, CollectionParameters, DatableString, Level, SafeInteger } from "./base.js";
import { SpacedRepetitionSystemStageNumber } from "./spaced-repetition-systems.js";
import { SubjectTuple, SubjectType } from "./subjects.js";

/**
 * Assignments contain information about a user's progress on a particular subject, including their current state and
 * timestamps for various progress milestones. Assignments are created when a user has passed all the components of the
 * given subject and the assignment is at or below their current level for the first time.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#assignments}
 */
export type Assignment = Types.Assignment;
export const Assignment = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned assignment. */
      data: v.object({
        /** When the related subject will be available in the user's review queue. */
        available_at: v.nullable(DatableString),
        /** When the user reaches SRS stage 9 the first time. */
        burned_at: v.nullable(DatableString),
        /** When the assignment was created. */
        created_at: DatableString,
        /** Indicates if the associated subject has been hidden, preventing it from appearing in lessons or reviews. */
        hidden: v.boolean(),
        /** When the user reaches SRS stage `5` for the first time. */
        passed_at: v.nullable(DatableString),
        /** When the subject is resurrected and placed back in the user's review queue. */
        resurrected_at: v.nullable(DatableString),
        /**
         * The current SRS stage interval. The interval range is determined by the related subject's Spaced Repetition
         * System.
         */
        srs_stage: SpacedRepetitionSystemStageNumber,
        /** When the user completes the lesson for the related subject. */
        started_at: v.nullable(DatableString),
        /** Unique identifier of the associated subject. */
        subject_id: SafeInteger,
        /** The type of the associated subject. */
        subject_type: SubjectType,
        /**
         * When the related subjects has its prerequisites satisfied and is made available in lessons.
         *
         * Prerequisites are:
         *
         * - The subject components have reached SRS stage 5 once (they have been “passed”).
         * - The user's level is equal to or greater than the level of the assignment’s subject.
         */
        unlocked_at: v.nullable(DatableString),
      }),
      /** A unique number identifying the assignment. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("assignment"),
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
export function isAssignment(value: unknown): value is Assignment {
  return v.is(Assignment, value);
}

/**
 * A collection of assignments returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-assignments}
 */
export type AssignmentCollection = Types.AssignmentCollection;
export const AssignmentCollection = v.object(
  v.entriesFromObjects([
    BaseCollection,
    v.object({
      /** An array of returned assignments. */
      data: v.array(Assignment),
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
export function isAssignmentCollection(value: unknown): value is AssignmentCollection {
  return v.is(AssignmentCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for an Assignment Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-assignments}
 */
export type AssignmentParameters = Types.AssignmentParameters;
export const AssignmentParameters = v.object(
  v.entriesFromObjects([
    CollectionParameters,
    v.object({
      /** Only assignments available at or after this time are returned. */
      available_after: v.exactOptional(v.union([DatableString, v.date()], m.dateUnion)),
      /** Only assignments available at or before this time are returned. */
      available_before: v.exactOptional(v.union([DatableString, v.date()], m.dateUnion)),
      /**
       * When set to `true`, returns assignments that have a value in `data.burned_at`. Returns assignments with a
       * `null` `data.burned_at` if `false`.
       */
      burned: v.exactOptional(v.boolean()),
      /** Return assignments with a matching value in the `hidden` attribute. */
      hidden: v.exactOptional(v.boolean()),
      /** When set to `true`, returns assignments which are immediately available for lessons. */
      immediately_available_for_lessons: v.exactOptional(v.boolean()),
      /** When set to `true`, returns assignments which are immediately available for review. */
      immediately_available_for_review: v.exactOptional(v.boolean()),
      /** When set to `true`, returns assignments which are in the review state. */
      in_review: v.exactOptional(v.boolean()),
      /**
       * Only assignments where the associated subject level matches one of the array values are returned. Valid values
       * range from `1` to `60`.
       */
      levels: v.exactOptional(v.array(Level)),
      /**
       * Only assignments where `data.srs_stage` matches one of the array values are returned. Valid values range from
       * `0` to `9`.
       */
      srs_stages: v.exactOptional(v.array(SpacedRepetitionSystemStageNumber)),
      /**
       * When set to `true`, returns assignments that have a value in `data.started_at`. Returns assignments with a
       * `null` `data.started_at` if `false`.
       */
      started: v.exactOptional(v.boolean()),
      /** Only assignments where `data.subject_id` matches one of the array values are returned. */
      subject_ids: v.exactOptional(v.array(SafeInteger)),
      /** Only assignments where `data.subject_type` matches one of the array values are returned. */
      subject_types: v.exactOptional(SubjectTuple),
      /**
       * When set to true, returns assignments that have a value in `data.unlocked_at`. Returns assignments with a
       * `null` `data.unlocked_at` if `false`.
       */
      unlocked: v.exactOptional(v.boolean()),
    }),
  ]),
);

/**
 * The optional payload used in the request to start a new assignment via the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#start-an-assignment}
 */
export type AssignmentPayload = Types.AssignmentPayload;
export const AssignmentPayload = v.object({
  /** Specify properties of the Assignment; currently only `started_at` is supported. */
  assignment: v.object({
    /** When the assignment was started. Must be greater than or equal to the assignment's `unlocked_at` date. */
    started_at: v.exactOptional(v.union([DatableString, v.date()], m.dateUnion)),
  }),
});
