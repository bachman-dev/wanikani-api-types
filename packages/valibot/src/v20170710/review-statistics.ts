// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";

import { BaseCollection, BaseResource, CollectionParameters, DatableString, SafeInteger } from "./base.js";
import { SubjectTuple, SubjectType } from "./subjects.js";

/**
 * Review statistics summarize the activity recorded in reviews. They contain sum the number of correct and incorrect
 * answers for both meaning and reading. They track current and maximum streaks of correct answers. They store the
 * overall percentage of correct answers versus total answers.
 *
 * A review statistic is created when the user has done their first review on the related subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#review-statistics}
 */
export type ReviewStatistic = Types.ReviewStatistic;
export const ReviewStatistic = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned review statistic. */
      data: v.object({
        /** Timestamp when the review statistic was created. */
        created_at: DatableString,
        /** Indicates if the associated subject has been hidden, preventing it from appearing in lessons or reviews. */
        hidden: v.boolean(),
        /** Total number of correct answers submitted for the meaning of the associated subject. */
        meaning_correct: SafeInteger,
        /** The current, uninterrupted series of correct answers given for the meaning of the associated subject. */
        meaning_current_streak: SafeInteger,
        /** Total number of incorrect answers submitted for the meaning of the associated subject. */
        meaning_incorrect: SafeInteger,
        /** The longest, uninterrupted series of correct answers ever given for the meaning of the associated subject. */
        meaning_max_streak: SafeInteger,
        /** The overall correct answer rate by the user for the subject, including both meaning and reading. */
        percentage_correct: v.number(),
        /** Total number of correct answers submitted for the reading of the associated subject. */
        reading_correct: SafeInteger,
        /** The current, uninterrupted series of correct answers given for the reading of the associated subject. */
        reading_current_streak: SafeInteger,
        /** Total number of incorrect answers submitted for the reading of the associated subject. */
        reading_incorrect: SafeInteger,
        /** The longest, uninterrupted series of correct answers ever given for the reading of the associated subject. */
        reading_max_streak: SafeInteger,
        /** Unique identifier of the associated subject. */
        subject_id: SafeInteger,
        /** The type of the associated subject. */
        subject_type: SubjectType,
      }),
      /** A unique number identifying the review statistic. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("review_statistic"),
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
export function isReviewStatistic(value: unknown): value is ReviewStatistic {
  return v.is(ReviewStatistic, value);
}

/**
 * A collection of review statistics returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-review-statistics}
 */
export type ReviewStatisticCollection = Types.ReviewStatisticCollection;
export const ReviewStatisticCollection = v.object(
  v.entriesFromObjects([
    BaseCollection,
    v.object({
      /** An array of returned review statistics. */
      data: v.array(ReviewStatistic),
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
export function isReviewStatisticCollection(value: unknown): value is ReviewStatisticCollection {
  return v.is(ReviewStatisticCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Review Statistic Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-review-statistics}
 */
export type ReviewStatisticParameters = Types.ReviewStatisticParameters;
export const ReviewStatisticParameters = v.object(
  v.entriesFromObjects([
    CollectionParameters,
    v.object({
      /** Return review statistics with a matching value in the `hidden` attribute. */
      hidden: v.exactOptional(v.boolean()),
      /** Return review statistics where the `percentage_correct` is greater than the value. */
      percentages_greater_than: v.exactOptional(v.number()),
      /** Return review statistics where the `percentage_correct` is less than the value. */
      percentages_less_than: v.exactOptional(v.number()),
      /** Only review statistics where `data.subject_id` matches one of the array values are returned. */
      subject_ids: v.exactOptional(v.array(SafeInteger)),
      /** Only review statistics where `data.subject_type` matches one of the array values are returned. */
      subject_types: v.exactOptional(SubjectTuple),
    }),
  ]),
);
