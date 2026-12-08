// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

/* oxlint-disable typescript/no-deprecated -- The API still returns deprecated properties, so they're validated */

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as z from "zod/mini";
import { MAX_LESSON_BATCH_SIZE, MIN_LESSON_BATCH_SIZE } from "@bachman-dev/wanikani-api-types/v20170710";

import { BaseResource, DatableString, Level, SafeInteger } from "./base.js";

export { MIN_LESSON_BATCH_SIZE, MAX_LESSON_BATCH_SIZE } from "@bachman-dev/wanikani-api-types/v20170710";

/** A number representing a valid lesson batch size in WaniKani, from `3` to `10`. */
export type LessonBatchSizeNumber = Types.LessonBatchSizeNumber;
export const LessonBatchSizeNumber = z.toZod<Types.LessonBatchSizeNumber>()(
  SafeInteger.check(z.minimum(MIN_LESSON_BATCH_SIZE), z.maximum(MAX_LESSON_BATCH_SIZE)),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isLessonBatchSizeNumber(value: unknown): value is LessonBatchSizeNumber {
  return z.validate(LessonBatchSizeNumber, value);
}

/**
 * User settings specific to the WaniKani application.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#user}
 */
export type UserPreferences = Types.UserPreferences;
export const UserPreferences = z.toZod<Types.UserPreferences>()(
  z.object({
    /**
     * @deprecated This is a deprecated user preference. It will always return `1` and cannot be set. It exists only to
     *   ensure existing consumers of this API don't break.
     */
    default_voice_actor_id: SafeInteger,
    /** Automatically play pronunciation audio for vocabulary during extra study. */
    extra_study_autoplay_audio: z.boolean(),
    /** Automatically play pronunciation audio for vocabulary during lessons. */
    lessons_autoplay_audio: z.boolean(),
    /** Number of subjects introduced to the user during lessons before quizzing. */
    lessons_batch_size: LessonBatchSizeNumber,
    /**
     * @deprecated This is a deprecated user preference. It always returns `ascending_level_then_subject`. Setting this
     *   preference will do nothing. It exists only to ensure existing consumers of this API don't break.
     */
    lessons_presentation_order: z.enum(["ascending_level_then_shuffled", "ascending_level_then_subject", "shuffled"]),
    /** Automatically play pronunciation audio for vocabulary during reviews. */
    reviews_autoplay_audio: z.boolean(),
    /** Toggle for display SRS change indicator after a subject has been completely answered during review. */
    reviews_display_srs_indicator: z.boolean(),
    /** The order in which reviews are presented. The options are `lower_levels_first` and `shuffled`. */
    reviews_presentation_order: z.enum(["lower_levels_first", "shuffled"]),
  }),
);

/**
 * A user and their status/information on WaniKani.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#user}
 */
export type User = Types.User;
export const User = z.toZod<Types.User>()(
  z.object({
    ...BaseResource.shape,
    /** Data for the returned user. */
    data: z.object({
      /**
       * If the user is on vacation, this will be the timestamp of when that vacation started. If the user is not on
       * vacation, this is `null`.
       */
      current_vacation_started_at: z.nullable(DatableString),
      /** A user's unique ID string. */
      id: z.string(),
      /** The current level of the user. This ignores subscription status. */
      level: Level,
      /** User settings specific to the WaniKani application. */
      preferences: UserPreferences,
      /** The URL to the user's public facing profile page. */
      profile_url: z.string(),
      /** The signup date for the user. */
      started_at: DatableString,
      /** Details about the user's subscription state. */
      subscription: z.object({
        /** Whether or not the user currently has a paid subscription. */
        active: z.boolean(),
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
        period_ends_at: z.nullable(DatableString),
        /**
         * The type of subscription the user has. Options are following: `free`, `recurring`, and `lifetime`. A type of
         * `unknown` means the user subscription state isn't exactly known. This is a weird state on WaniKani, should be
         * treated as `free`, and reported to the WaniKani developers.
         */
        type: z.enum(["free", "lifetime", "recurring", "unknown"]),
      }),
      /** The user's username. */
      username: z.string(),
    }),
    /** The kind of object returned. */
    object: z.literal("user"),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isUser(value: unknown): value is User {
  return z.validate(User, value);
}

/**
 * The payload sent to the WaniKani API to update a user's preferences.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#update-user-information}
 */
export type UserPreferencesPayload = Types.UserPreferencesPayload;
export const UserPreferencesPayload = z.toZod<Types.UserPreferencesPayload>()(
  z.object({
    /** The user object, as part of the payload. */
    user: z.object({
      /** The user preferences to be updated; only those specified in the object will be updated. */
      preferences: z.object({
        /**
         * @deprecated This is a deprecated user preference. It will always return `1` and cannot be set. It exists only to
         *   ensure existing consumers of this API don't break.
         */
        default_voice_actor_id: z.exactOptional(UserPreferences.shape.default_voice_actor_id),
        /** Automatically play pronunciation audio for vocabulary during extra study. */
        extra_study_autoplay_audio: z.exactOptional(UserPreferences.shape.extra_study_autoplay_audio),
        /** Automatically play pronunciation audio for vocabulary during lessons. */
        lessons_autoplay_audio: z.exactOptional(UserPreferences.shape.lessons_autoplay_audio),
        /** Number of subjects introduced to the user during lessons before quizzing. */
        lessons_batch_size: z.exactOptional(UserPreferences.shape.lessons_batch_size),
        /**
         * @deprecated This is a deprecated user preference. It always returns `ascending_level_then_subject`. Setting this
         *   preference will do nothing. It exists only to ensure existing consumers of this API don't break.
         */
        lessons_presentation_order: z.exactOptional(UserPreferences.shape.lessons_presentation_order),
        /** Automatically play pronunciation audio for vocabulary during reviews. */
        reviews_autoplay_audio: z.exactOptional(UserPreferences.shape.reviews_autoplay_audio),
        /** Toggle for display SRS change indicator after a subject has been completely answered during review. */
        reviews_display_srs_indicator: z.exactOptional(UserPreferences.shape.reviews_display_srs_indicator),
        /** The order in which reviews are presented. The options are `lower_levels_first` and `shuffled`. */
        reviews_presentation_order: z.exactOptional(UserPreferences.shape.reviews_presentation_order),
      }),
    }),
  }),
);
