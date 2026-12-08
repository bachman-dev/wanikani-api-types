// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type { BaseCollection, BaseResource, CollectionParameters, DatableString, SafeInteger } from "./base.js";
import type { SubjectTuple, SubjectType } from "./subjects.js";

/**
 * Data found in all study materials whether they are being created/updated, or received from the WaniKani API.
 *
 * @remarks
 *   For creating study materials, use {@link StudyMaterialCreatePayload}; for updating study materials, use
 *   {@link StudyMaterialUpdatePayload}.
 */
export interface StudyMaterialBaseData {
  /** Free form note related to the meaning(s) of the associated subject. */
  meaning_note: string;

  /** Synonyms for the meaning of the subject. These are used as additional correct answers during reviews. */
  meaning_synonyms: string[];

  /** Free form note related to the reading(s) of the associated subject. */
  reading_note: string;
}

/**
 * Study materials store user-specific notes and synonyms for a given subject. The records are created as soon as the
 * user enters any study information.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#study-materials}
 */
export interface StudyMaterial extends BaseResource {
  /** Data for the returned study material. */
  data: StudyMaterialBaseData & {
    /** Timestamp when the study material was created. */
    created_at: DatableString;

    /** Indicates if the associated subject has been hidden, preventing it from appearing in lessons or reviews. */
    hidden: boolean;

    /** Unique identifier of the associated subject. */
    subject_id: SafeInteger;

    /** The type of the associated subject. */
    subject_type: SubjectType;
  };

  /** A unique number identifying the study material. */
  id: SafeInteger;

  /** The kind of object returned. */
  object: "study_material";
}

/**
 * A collection of study materials returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-study-materials}
 */
export interface StudyMaterialCollection extends BaseCollection {
  /** An array of returned study materials. */
  data: StudyMaterial[];
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Study Material Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-study-materials}
 */
export interface StudyMaterialParameters extends CollectionParameters {
  /** Return study materials with a matching value in the `hidden` attribute. */
  hidden?: boolean;

  /** Only study material records where `data.subject_id` matches one of the array values are returned. */
  subject_ids?: SafeInteger[];

  /** Only study material records where `data.subject_type` matches one of the array values are returned. */
  subject_types?: SubjectTuple;
}

/**
 * The properties of a study material that can be set when updating it.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#update-a-study-material}
 */
export type StudyMaterialUpdateData = Partial<StudyMaterialBaseData>;

/**
 * The properties of a study material that can be set when creating it.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#create-a-study-material}
 */
export interface StudyMaterialCreateData extends StudyMaterialUpdateData {
  /** Unique identifier of the associated subject. */
  subject_id: SafeInteger;
}

/**
 * The payload sent to the WaniKani API when updating study materials.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#update-a-study-material}
 */
export interface StudyMaterialUpdatePayload {
  /** The study material properties to update. */
  study_material: StudyMaterialUpdateData;
}

/**
 * The payload sent to the WaniKani API when creating new study materials.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#create-a-study-material}
 */
export interface StudyMaterialCreatePayload {
  /** The properties of the study material to create. */
  study_material: StudyMaterialCreateData;
}
