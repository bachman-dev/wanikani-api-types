// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";

import { BaseCollection, BaseResource, CollectionParameters, DatableString, SafeInteger } from "./base.js";
import { SubjectTuple, SubjectType } from "./subjects.js";

/**
 * Data found in all study materials whether they are being created/updated, or received from the WaniKani API.
 *
 * @remarks
 *   For creating study materials, use {@link StudyMaterialCreatePayload}; for updating study materials, use
 *   {@link StudyMaterialUpdatePayload}.
 */
export type StudyMaterialBaseData = Types.StudyMaterialBaseData;
export const StudyMaterialBaseData = v.object({
  /** Free form note related to the meaning(s) of the associated subject. */
  meaning_note: v.string(),
  /** Synonyms for the meaning of the subject. These are used as additional correct answers during reviews. */
  meaning_synonyms: v.array(v.string()),
  /** Free form note related to the reading(s) of the associated subject. */
  reading_note: v.string(),
});

/**
 * Study materials store user-specific notes and synonyms for a given subject. The records are created as soon as the
 * user enters any study information.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#study-materials}
 */
export type StudyMaterial = Types.StudyMaterial;
export const StudyMaterial = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned study material. */
      data: v.object(
        v.entriesFromObjects([
          StudyMaterialBaseData,
          v.object({
            /** Timestamp when the study material was created. */
            created_at: DatableString,
            /** Indicates if the associated subject has been hidden, preventing it from appearing in lessons or reviews. */
            hidden: v.boolean(),
            /** Unique identifier of the associated subject. */
            subject_id: SafeInteger,
            /** The type of the associated subject. */
            subject_type: SubjectType,
          }),
        ]),
      ),
      /** A unique number identifying the study material. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("study_material"),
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
export function isStudyMaterial(value: unknown): value is StudyMaterial {
  return v.is(StudyMaterial, value);
}

/**
 * A collection of study materials returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-study-materials}
 */
export type StudyMaterialCollection = Types.StudyMaterialCollection;
export const StudyMaterialCollection = v.object(
  v.entriesFromObjects([
    BaseCollection,
    v.object({
      /** An array of returned study materials. */
      data: v.array(StudyMaterial),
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
export function isStudyMaterialCollection(value: unknown): value is StudyMaterialCollection {
  return v.is(StudyMaterialCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Study Material Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-study-materials}
 */
export type StudyMaterialParameters = Types.StudyMaterialParameters;
export const StudyMaterialParameters = v.object(
  v.entriesFromObjects([
    CollectionParameters,
    v.object({
      /** Return study materials with a matching value in the `hidden` attribute. */
      hidden: v.exactOptional(v.boolean()),
      /** Only study material records where `data.subject_id` matches one of the array values are returned. */
      subject_ids: v.exactOptional(v.array(SafeInteger)),
      /** Only study material records where `data.subject_type` matches one of the array values are returned. */
      subject_types: v.exactOptional(SubjectTuple),
    }),
  ]),
);

/**
 * The properties of a study material that can be set when updating it.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#update-a-study-material}
 */
export type StudyMaterialUpdateData = Types.StudyMaterialUpdateData;
export const StudyMaterialUpdateData = v.object({
  /** Free form note related to the meaning(s) of the associated subject. */
  meaning_note: v.exactOptional(StudyMaterialBaseData.entries.meaning_note),
  /** Synonyms for the meaning of the subject. These are used as additional correct answers during reviews. */
  meaning_synonyms: v.exactOptional(StudyMaterialBaseData.entries.meaning_synonyms),
  /** Free form note related to the reading(s) of the associated subject. */
  reading_note: v.exactOptional(StudyMaterialBaseData.entries.reading_note),
});

/**
 * The properties of a study material that can be set when creating it.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#create-a-study-material}
 */
export type StudyMaterialCreateData = Types.StudyMaterialCreateData;
export const StudyMaterialCreateData = v.object(
  v.entriesFromObjects([
    StudyMaterialUpdateData,
    v.object({
      /** Unique identifier of the associated subject. */
      subject_id: SafeInteger,
    }),
  ]),
);

/**
 * The payload sent to the WaniKani API when updating study materials.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#update-a-study-material}
 */
export type StudyMaterialUpdatePayload = Types.StudyMaterialUpdatePayload;
export const StudyMaterialUpdatePayload = v.object({
  /** The study material properties to update. */
  study_material: StudyMaterialUpdateData,
});

/**
 * The payload sent to the WaniKani API when creating new study materials.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#create-a-study-material}
 */
export type StudyMaterialCreatePayload = Types.StudyMaterialCreatePayload;
export const StudyMaterialCreatePayload = v.object({
  /** The properties of the study material to create. */
  study_material: StudyMaterialCreateData,
});
