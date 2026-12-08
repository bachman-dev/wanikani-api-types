// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";

import * as m from "./lang/index.js";
import { Assignment } from "./assignments.js";
import { BaseCollection, BaseResource, CollectionParameters, DatableString, SafeInteger } from "./base.js";
import { ReviewStatistic } from "./review-statistics.js";
import { SpacedRepetitionSystemStageNumber } from "./spaced-repetition-systems.js";

/**
 * Reviews log all the correct and incorrect answers provided through the 'Reviews' section of WaniKani. Review records
 * are created when a user answers all the parts of a subject correctly once; some subjects have both meaning or reading
 * parts, and some only have one or the other. Note that reviews are not created for the quizzes in lessons.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#reviews}
 */
export type Review = Types.Review;
export const Review = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned review. */
      data: v.object({
        /** Unique identifier of the associated assignment. */
        assignment_id: SafeInteger,
        /** Timestamp when the review was created. */
        created_at: DatableString,
        /**
         * The SRS stage interval calculated from the number of correct and incorrect answers, with valid values ranging
         * from `1` to `9`.
         */
        ending_srs_stage: SpacedRepetitionSystemStageNumber,
        /** The number of times the user has answered the meaning incorrectly. */
        incorrect_meaning_answers: SafeInteger,
        /** The number of times the user has answered the reading incorrectly. */
        incorrect_reading_answers: SafeInteger,
        /** Unique identifier of the associated `spaced_repetition_system`. */
        spaced_repetition_system_id: SafeInteger,
        /** The starting SRS stage interval, with valid values ranging from `1` to `8`. */
        starting_srs_stage: SpacedRepetitionSystemStageNumber,
        /** Unique identifier of the associated subject. */
        subject_id: SafeInteger,
      }),
      /** A unique number identifying the review. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("review"),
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
export function isReview(value: unknown): value is Review {
  return v.is(Review, value);
}

/**
 * A collection of reviews returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-reviews}
 */
export type ReviewCollection = Types.ReviewCollection;
export const ReviewCollection = v.object(
  v.entriesFromObjects([
    BaseCollection,
    v.object({
      /** An array of returned reviews. */
      data: v.array(Review),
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
export function isReviewCollection(value: unknown): value is ReviewCollection {
  return v.is(ReviewCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Review Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-reviews}
 */
export type ReviewParameters = Types.ReviewParameters;
export const ReviewParameters = v.object(
  v.entriesFromObjects([
    CollectionParameters,
    v.object({
      /** Only reviews where `data.assignment_id` matches one of the array values are returned. */
      assignment_ids: v.exactOptional(v.array(SafeInteger)),
      /** Only reviews where `data.subject_id` matches one of the array values are returned. */
      subject_ids: v.exactOptional(v.array(SafeInteger)),
    }),
  ]),
);

/**
 * The payload used in the request to create a new review via the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#create-a-review}
 */
export type ReviewPayload = Types.ReviewPayload;
export const ReviewPayload = v.object({
  /** A review object with either the `assignment_id` or `subject_id` specified. */
  review: v.intersect(
    [
      v.object({
        /** Must be zero or a positive number. This is the number of times the meaning was answered incorrectly. */
        incorrect_meaning_answers: SafeInteger,
        /**
         * Must be zero or a positive number. This is the number of times the reading was answered incorrectly. Note
         * that subjects with a type of `radical` do not quiz on readings. Thus, set this value to `0`.
         */
        incorrect_reading_answers: SafeInteger,
        /**
         * Timestamp when the review was completed. Defaults to the time of the request if omitted from the request
         * body. Must be in the past, but after `assignment.available_at`.
         */
        created_at: v.exactOptional(v.union([DatableString, v.date()], m.dateUnion)),
      }),
      v.union(
        [
          v.object({
            /** Unique identifier of the assignment. This or `subject_id` must be set. */
            assignment_id: SafeInteger,
            /** The `subject_id` should not be set at the same time as `assignment_id`. */
            subject_id: v.exactOptional(v.never()),
          }),
          v.object({
            /** Unique identifier of the subject. This or `assignment_id` must be set. */
            subject_id: SafeInteger,
            /** The `assignment_id` should never be set at the same time as `subject_id`. */
            assignment_id: v.exactOptional(v.never()),
          }),
        ],
        m.reviewPayloadUnion,
      ),
    ],
    m.reviewPayloadIntersect,
  ),
});

/**
 * A created review returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#create-a-review}
 */
export type CreatedReview = Types.CreatedReview;
export const CreatedReview = v.object(
  v.entriesFromObjects([
    Review,
    v.object({
      /** The resources updated alongside creating the review. */
      resources_updated: v.object({
        /**
         * The updated assignment upon creating the review.
         *
         * @see {@link https://docs.api.wanikani.com/20170710/#assignments}
         */
        assignment: Assignment,
        /**
         * The updated review statistic upon creating the review.
         *
         * @see {@link https://docs.api.wanikani.com/20170710/#review-statistics}
         */
        review_statistic: ReviewStatistic,
      }),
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
export function isCreatedReview(value: unknown): value is CreatedReview {
  return v.is(CreatedReview, value);
}
