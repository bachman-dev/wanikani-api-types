// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

/* oxlint-disable typescript/no-deprecated -- The API still returns deprecated properties, so they're validated */

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";
import { MAX_LESSON_BATCH_SIZE, MIN_LESSON_BATCH_SIZE } from "@bachman-dev/wanikani-api-types/v20170710";

import { BaseResource, DatableString, Level, SafeInteger } from "./base.js";

export { MIN_LESSON_BATCH_SIZE, MAX_LESSON_BATCH_SIZE } from "@bachman-dev/wanikani-api-types/v20170710";

/** A number representing a valid lesson batch size in WaniKani, from `3` to `10`. */
export type LessonBatchSizeNumber = Types.LessonBatchSizeNumber;
export const LessonBatchSizeNumber = v.pipe(
  SafeInteger,
  v.minValue(MIN_LESSON_BATCH_SIZE),
  v.maxValue(MAX_LESSON_BATCH_SIZE),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isLessonBatchSizeNumber(value: unknown): value is LessonBatchSizeNumber {
  return v.is(LessonBatchSizeNumber, value);
}

/**
 * User settings specific to the WaniKani application.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#user}
 */
export type UserPreferences = Types.UserPreferences;
export const UserPreferences = v.object({
  /**
   * @deprecated This is a deprecated user preference. It will always return `1` and cannot be set. It exists only to
   *   ensure existing consumers of this API don't break.
   */
  default_voice_actor_id: SafeInteger,
  /** Automatically play pronunciation audio for vocabulary during extra study. */
  extra_study_autoplay_audio: v.boolean(),
  /** Automatically play pronunciation audio for vocabulary during lessons. */
  lessons_autoplay_audio: v.boolean(),
  /** Number of subjects introduced to the user during lessons before quizzing. */
  lessons_batch_size: LessonBatchSizeNumber,
  /**
   * @deprecated This is a deprecated user preference. It always returns `ascending_level_then_subject`. Setting this
   *   preference will do nothing. It exists only to ensure existing consumers of this API don't break.
   */
  lessons_presentation_order: v.picklist(["ascending_level_then_shuffled", "ascending_level_then_subject", "shuffled"]),
  /** Automatically play pronunciation audio for vocabulary during reviews. */
  reviews_autoplay_audio: v.boolean(),
  /** Toggle for display SRS change indicator after a subject has been completely answered during review. */
  reviews_display_srs_indicator: v.boolean(),
  /** The order in which reviews are presented. The options are `lower_levels_first` and `shuffled`. */
  reviews_presentation_order: v.picklist(["lower_levels_first", "shuffled"]),
});

/**
 * A user and their status/information on WaniKani.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#user}
 */
export type User = Types.User;
export const User = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned user. */
      data: v.object({
        /**
         * If the user is on vacation, this will be the timestamp of when that vacation started. If the user is not on
         * vacation, this is `null`.
         */
        current_vacation_started_at: v.nullable(DatableString),
        /** A user's unique ID string. */
        id: v.string(),
        /** The current level of the user. This ignores subscription status. */
        level: Level,
        /** User settings specific to the WaniKani application. */
        preferences: UserPreferences,
        /** The URL to the user's public facing profile page. */
        profile_url: v.string(),
        /** The signup date for the user. */
        started_at: DatableString,
        /** Details about the user's subscription state. */
        subscription: v.object({
          /** Whether or not the user currently has a paid subscription. */
          active: v.boolean(),
          /**
           * The maximum level of content accessible to the user for lessons, reviews, and content review. For
           * unsubscribed/free users, the maximum level is `3`. For subscribed users, this is `60`.
           *
           * **Any application that uses data from the WaniKani API must respect these access limits.**
           */
          max_level_granted: Level,
          /**
           * The date when the user's subscription period ends. If the user has subscription type `lifetime` or `free`
           * then the value is `null`.
           */
          period_ends_at: v.nullable(DatableString),
          /**
           * The type of subscription the user has. Options are following: `free`, `recurring`, and `lifetime`. A type
           * of `unknown` means the user subscription state isn't exactly known. This is a weird state on WaniKani,
           * should be treated as `free`, and reported to the WaniKani developers.
           */
          type: v.picklist(["free", "lifetime", "recurring", "unknown"]),
        }),
        /** The user's username. */
        username: v.string(),
      }),
      /** The kind of object returned. */
      object: v.literal("user"),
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
export function isUser(value: unknown): value is User {
  return v.is(User, value);
}

/**
 * The payload sent to the WaniKani API to update a user's preferences.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#update-user-information}
 */
export type UserPreferencesPayload = Types.UserPreferencesPayload;
export const UserPreferencesPayload = v.object({
  /** The user object, as part of the payload. */
  user: v.object({
    /** The user preferences to be updated; only those specified in the object will be updated. */
    preferences: v.object({
      /**
       * @deprecated This is a deprecated user preference. It will always return `1` and cannot be set. It exists only to
       *   ensure existing consumers of this API don't break.
       */
      default_voice_actor_id: v.exactOptional(UserPreferences.entries.default_voice_actor_id),
      /** Automatically play pronunciation audio for vocabulary during extra study. */
      extra_study_autoplay_audio: v.exactOptional(UserPreferences.entries.extra_study_autoplay_audio),
      /** Automatically play pronunciation audio for vocabulary during lessons. */
      lessons_autoplay_audio: v.exactOptional(UserPreferences.entries.lessons_autoplay_audio),
      /** Number of subjects introduced to the user during lessons before quizzing. */
      lessons_batch_size: v.exactOptional(UserPreferences.entries.lessons_batch_size),
      /**
       * @deprecated This is a deprecated user preference. It always returns `ascending_level_then_subject`. Setting this
       *   preference will do nothing. It exists only to ensure existing consumers of this API don't break.
       */
      lessons_presentation_order: v.exactOptional(UserPreferences.entries.lessons_presentation_order),
      /** Automatically play pronunciation audio for vocabulary during reviews. */
      reviews_autoplay_audio: v.exactOptional(UserPreferences.entries.reviews_autoplay_audio),
      /** Toggle for display SRS change indicator after a subject has been completely answered during review. */
      reviews_display_srs_indicator: v.exactOptional(UserPreferences.entries.reviews_display_srs_indicator),
      /** The order in which reviews are presented. The options are `lower_levels_first` and `shuffled`. */
      reviews_presentation_order: v.exactOptional(UserPreferences.entries.reviews_presentation_order),
    }),
  }),
});
