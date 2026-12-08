// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

/* oxlint-disable unicorn/prefer-export-from -- Aliases are declared, rather than re-exported, so they're documented */

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as z from "zod/mini";

import { BaseCollection, BaseResource, CollectionParameters, DatableString, SafeInteger } from "./base.js";

/**
 * Available voice actors used for vocabulary reading pronunciation audio.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#voice-actors}
 */
export type VoiceActor = Types.VoiceActor;
export const VoiceActor = z.toZod<Types.VoiceActor>()(
  z.object({
    ...BaseResource.shape,
    /** Data for the returned voice actor. */
    data: z.object({
      /** Timestamp for when the voice actor was added to WaniKani. */
      created_at: DatableString,
      /** Details about the voice actor. */
      description: z.string(),
      /** The voice actor's gender, either `male` or `female`. */
      gender: z.enum(["female", "male"]),
      /** The voice actor's name. */
      name: z.string(),
    }),
    /** A unique number identifying the voice actor. */
    id: SafeInteger,
    /** The kind of object returned. */
    object: z.literal("voice_actor"),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isVoiceActor(value: unknown): value is VoiceActor {
  return z.validate(VoiceActor, value);
}

/**
 * A collection of voice actors returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-voice-actors}
 */
export type VoiceActorCollection = Types.VoiceActorCollection;
export const VoiceActorCollection = z.toZod<Types.VoiceActorCollection>()(
  z.object({
    ...BaseCollection.shape,
    /** An array of returned voice actors. */
    data: z.array(VoiceActor),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isVoiceActorCollection(value: unknown): value is VoiceActorCollection {
  return z.validate(VoiceActorCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Voice Actor Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-voice-actors}
 */
export type VoiceActorParameters = Types.VoiceActorParameters;
export const VoiceActorParameters = CollectionParameters;
