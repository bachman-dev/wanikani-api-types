// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type { BaseCollection, BaseResource, CollectionParameters, DatableString, SafeInteger } from "./base.js";

/**
 * Available voice actors used for vocabulary reading pronunciation audio.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#voice-actors}
 */
export interface VoiceActor extends BaseResource {
  /** Data for the returned voice actor. */
  data: {
    /** Timestamp for when the voice actor was added to WaniKani. */
    created_at: DatableString;

    /** Details about the voice actor. */
    description: string;

    /** The voice actor's gender, either `male` or `female`. */
    gender: "female" | "male";

    /** The voice actor's name. */
    name: string;
  };

  /** A unique number identifying the voice actor. */
  id: SafeInteger;

  /** The kind of object returned. */
  object: "voice_actor";
}

/**
 * A collection of voice actors returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-voice-actors}
 */
export interface VoiceActorCollection extends BaseCollection {
  /** An array of returned voice actors. */
  data: VoiceActor[];
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Voice Actor Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-voice-actors}
 */
export type VoiceActorParameters = CollectionParameters;
