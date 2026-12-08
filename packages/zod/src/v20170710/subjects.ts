// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as z from "zod/mini";

import * as m from "./lang/index.js";
import { BaseCollection, BaseResource, CollectionParameters, DatableString, Level, SafeInteger } from "./base.js";

/**
 * The types of subjects used on WaniKani and its API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectType = Types.SubjectType;
export const SubjectType = z.toZod<Types.SubjectType>()(z.enum(["kana_vocabulary", "kanji", "radical", "vocabulary"]));

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSubjectType(value: unknown): value is SubjectType {
  return z.validate(SubjectType, value);
}

/**
 * A non-empty array of WaniKani subject types.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectTuple = Types.SubjectTuple;
export const SubjectTuple = z.toZod<Types.SubjectTuple>()(
  z
    .tuple([SubjectType], SubjectType)
    .check(z.refine((items) => new Set(items).size === items.length, { error: m.subjectTupleDuplicate })),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSubjectTuple(value: unknown): value is SubjectTuple {
  return z.validate(SubjectTuple, value);
}

/**
 * A subject's auxilliary meanings.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectAuxiliaryMeaning = Types.SubjectAuxiliaryMeaning;
export const SubjectAuxiliaryMeaning = z.toZod<Types.SubjectAuxiliaryMeaning>()(
  z.object({
    /** A singular subject meaning. */
    meaning: z.string(),
    /**
     * Either `whitelist` or `blacklist`. When evaluating user input, whitelisted meanings are used to match for
     * correctness. Blacklisted meanings are used to match for incorrectness.
     */
    type: z.enum(["blacklist", "whitelist"]),
  }),
);

/**
 * Information pertaining to a subject's meaning.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectMeaning = Types.SubjectMeaning;
export const SubjectMeaning = z.toZod<Types.SubjectMeaning>()(
  z.object({
    /** Indicates if the meaning is used to evaluate user input for correctness. */
    accepted_answer: z.boolean(),
    /** A singular subject meaning. */
    meaning: z.string(),
    /** Indicates priority in the WaniKani system. */
    primary: z.boolean(),
  }),
);

/**
 * The common properties of all subjects on WaniKani.
 *
 * @remarks
 *   This only represents a partial structure of a subject, and it's highly recommended to use one of the child type
 *   definitions that extend this type definition.
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectBaseData = Types.SubjectBaseData;
export const SubjectBaseData = z.toZod<Types.SubjectBaseData>()(
  z.object({
    /** Collection of auxiliary meanings. */
    auxiliary_meanings: z.array(SubjectAuxiliaryMeaning),
    /** Timestamp when the subject was created. */
    created_at: DatableString,
    /** A URL pointing to the page on wanikani.com that provides detailed information about this subject. */
    document_url: z.string(),
    /**
     * Timestamp when the subject was hidden, indicating associated assignments will no longer appear in lessons or
     * reviews and that the subject page is no longer visible on wanikani.com.
     */
    hidden_at: z.nullable(DatableString),
    /**
     * The position that the subject appears in lessons. Note that the value is scoped to the level of the subject, so
     * there are duplicate values across levels.
     */
    lesson_position: SafeInteger,
    /** The level of the subject, from `1` to `60`. */
    level: Level,
    /** The subject's meaning mnemonic. */
    meaning_mnemonic: z.string(),
    /** The subject meanings. */
    meanings: z.array(SubjectMeaning),
    /**
     * The string that is used when generating the document URL for the subject. Radicals use their meaning, downcased.
     * Kanji and vocabulary use their characters.
     */
    slug: z.string(),
    /** Unique identifier of the associated Spaced Repetition System. */
    spaced_repetition_system_id: SafeInteger,
  }),
);

/**
 * A PNG image representing a radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalCharacterImagePng = Types.RadicalCharacterImagePng;
export const RadicalCharacterImagePng = z.toZod<Types.RadicalCharacterImagePng>()(
  z.object({
    /** The content type of the image. */
    content_type: z.literal("image/png"),
    /** Details about the image. Each `content_type` returns a uniquely structured object. */
    metadata: z.object({
      /** Color of the asset in hexadecimal */
      color: z.string(),
      /** Dimension of the asset in pixels */
      dimensions: z.string(),
      /** A name descriptor */
      style_name: z.string(),
    }),
    /** The location of the image. */
    url: z.string(),
  }),
);

/**
 * An SVG image representing a radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalCharacterImageSvg = Types.RadicalCharacterImageSvg;
export const RadicalCharacterImageSvg = z.toZod<Types.RadicalCharacterImageSvg>()(
  z.object({
    /** The content type of the image. */
    content_type: z.literal("image/svg+xml"),
    /** Details about the image. Each `content_type` returns a uniquely structured object. */
    metadata: z.object({
      /** The SVG asset contains built-in CSS styling. */
      inline_styles: z.boolean(),
    }),
    /** The location of the image. */
    url: z.string(),
  }),
);

/**
 * An image representing a radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalCharacterImage = Types.RadicalCharacterImage;
export const RadicalCharacterImage = z.toZod<Types.RadicalCharacterImage>()(
  z.discriminatedUnion("content_type", [RadicalCharacterImagePng, RadicalCharacterImageSvg]),
);

/**
 * Data returned only for radical subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalData = Types.RadicalData;
export const RadicalData = z.toZod<Types.RadicalData>()(
  z.object({
    ...SubjectBaseData.shape,
    /** An array of numeric identifiers for the kanji that have the radical as a component. */
    amalgamation_subject_ids: z.array(SafeInteger),
    /** A collection of images of the radical. */
    character_images: z.array(RadicalCharacterImage),
    /**
     * Unlike kanji and vocabulary, radicals can have a null value for characters. Not all radicals have a UTF entry, so
     * the radical must be visually represented with an image instead.
     */
    characters: z.nullable(z.string()),
  }),
);

/**
 * Information pertaining to a reading of a kanji subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanjiReading = Types.KanjiReading;
export const KanjiReading = z.toZod<Types.KanjiReading>()(
  z.object({
    /** Indicates if the reading is used to evaluate user input for correctness. */
    accepted_answer: z.boolean(),
    /** Indicates priority in the WaniKani system. */
    primary: z.boolean(),
    /** A singular subject reading. */
    reading: z.string(),
    /** The kanji reading's classfication: `kunyomi`, `nanori`, or `onyomi`. */
    type: z.enum(["kunyomi", "nanori", "onyomi"]),
  }),
);

/**
 * Data returned only for kanji subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanjiData = Types.KanjiData;
export const KanjiData = z.toZod<Types.KanjiData>()(
  z.object({
    ...SubjectBaseData.shape,
    /** An array of numeric identifiers for the vocabulary that have the kanji as a component. */
    amalgamation_subject_ids: z.array(SafeInteger),
    /** The UTF-8 characters for the subject, including kanji and hiragana. */
    characters: z.string(),
    /**
     * An array of numeric identifiers for the radicals that make up this kanji. Note that these are the subjects that
     * must have passed assignments in order to unlock this subject's assignment.
     */
    component_subject_ids: z.array(SafeInteger),
    /** Meaning hint for the kanji. */
    meaning_hint: z.nullable(z.string()),
    /** Reading hint for the kanji. */
    reading_hint: z.nullable(z.string()),
    /** The kanji's reading mnemonic. */
    reading_mnemonic: z.string(),
    /** Selected readings for the kanji. */
    readings: z.array(KanjiReading),
    /** An array of numeric identifiers for kanji which are visually similar to the kanji in question. */
    visually_similar_subject_ids: z.array(SafeInteger),
  }),
);

/**
 * Japanese context sentences for vocabulary, with a corresponding English translation.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyContextSentence = Types.VocabularyContextSentence;
export const VocabularyContextSentence = z.toZod<Types.VocabularyContextSentence>()(
  z.object({
    /** English translation of the sentence. */
    en: z.string(),
    /** Japanese context sentence. */
    ja: z.string(),
  }),
);

/**
 * Information pertaining to pronunciation audio for a vocabulary subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyPronunciationAudio = Types.VocabularyPronunciationAudio;
export const VocabularyPronunciationAudio = z.toZod<Types.VocabularyPronunciationAudio>()(
  z.object({
    /** The content type of the audio. Currently the API delivers `audio/mpeg`, `audio/ogg`, and `audio/webm`. */
    content_type: z.enum(["audio/mpeg", "audio/ogg", "audio/webm"]),
    /** Details about the pronunciation audio. */
    metadata: z.object({
      /** The gender of the voice actor. */
      gender: z.enum(["female", "male"]),
      /** Vocabulary being pronounced in kana. */
      pronunciation: z.string(),
      /** A unique ID shared between same source pronunciation audio. */
      source_id: SafeInteger,
      /** A unique ID belonging to the voice actor. */
      voice_actor_id: SafeInteger,
      /** Humanized name of the voice actor. */
      voice_actor_name: z.string(),
      /** Description of the voice. */
      voice_description: z.string(),
    }),
    /** The location of the audio. */
    url: z.string(),
  }),
);

/**
 * Information pertaining to a reading of a vocabulary subject..
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyReading = Types.VocabularyReading;
export const VocabularyReading = z.toZod<Types.VocabularyReading>()(
  z.object({
    /** Indicates if the reading is used to evaluate user input for correctness. */
    accepted_answer: z.boolean(),
    /** Indicates priority in the WaniKani system. */
    primary: z.boolean(),
    /** A singular subject reading. */
    reading: z.string(),
  }),
);

/**
 * Data returned only for vocabulary subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyData = Types.VocabularyData;
export const VocabularyData = z.toZod<Types.VocabularyData>()(
  z.object({
    ...SubjectBaseData.shape,
    /** The UTF-8 characters for the subject, including kanji and hiragana. */
    characters: z.string(),
    /**
     * An array of numeric identifiers for the kanji that make up this vocabulary. Note that these are the subjects that
     * must be have passed assignments in order to unlock this subject's assignment.
     */
    component_subject_ids: z.array(SafeInteger),
    /** A collection of context sentences. */
    context_sentences: z.array(VocabularyContextSentence),
    /** Parts of speech. */
    parts_of_speech: z.array(z.string()),
    /** A collection of pronunciation audio. */
    pronunciation_audios: z.array(VocabularyPronunciationAudio),
    /** The vocabulary's reading mnemonic. */
    reading_mnemonic: z.string(),
    /** Selected readings for the vocabulary. */
    readings: z.array(VocabularyReading),
  }),
);

/**
 * Data returned only for kana-only vocabulary subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanaVocabularyData = Types.KanaVocabularyData;
export const KanaVocabularyData = z.toZod<Types.KanaVocabularyData>()(
  z.object({
    ...SubjectBaseData.shape,
    /** The UTF-8 characters for the subject, including kanji and hiragana. */
    characters: z.string(),
    /** A collection of context sentences. */
    context_sentences: z.array(VocabularyContextSentence),
    /** Parts of speech. */
    parts_of_speech: z.array(z.string()),
    /** A collection of pronunciation audio. */
    pronunciation_audios: z.array(VocabularyPronunciationAudio),
  }),
);

/**
 * A kana-only vocabulary subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanaVocabulary = Types.KanaVocabulary;
export const KanaVocabulary = z.toZod<Types.KanaVocabulary>()(
  z.object({
    ...BaseResource.shape,
    /** Data for the returned kana-only vocabulary. */
    data: KanaVocabularyData,
    /** A unique number identifying the subject. */
    id: SafeInteger,
    /** The kind of object returned. */
    object: z.literal("kana_vocabulary"),
  }),
);

/**
 * A kanji subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type Kanji = Types.Kanji;
export const Kanji = z.toZod<Types.Kanji>()(
  z.object({
    ...BaseResource.shape,
    /** Data for the returned kanji. */
    data: KanjiData,
    /** A unique number identifying the subject. */
    id: SafeInteger,
    /** The kind of object returned. */
    object: z.literal("kanji"),
  }),
);

/**
 * A radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type Radical = Types.Radical;
export const Radical = z.toZod<Types.Radical>()(
  z.object({
    ...BaseResource.shape,
    /** Data for the returned radical. */
    data: RadicalData,
    /** A unique number identifying the subject. */
    id: SafeInteger,
    /** The kind of object returned. */
    object: z.literal("radical"),
  }),
);

/**
 * A vocabulary subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type Vocabulary = Types.Vocabulary;
export const Vocabulary = z.toZod<Types.Vocabulary>()(
  z.object({
    ...BaseResource.shape,
    /** Data for the returned vocabulary. */
    data: VocabularyData,
    /** A unique number identifying the subject. */
    id: SafeInteger,
    /** The kind of object returned. */
    object: z.literal("vocabulary"),
  }),
);

/**
 * The exact structure of a subject depends on the subject type. The available subject types are `kana_vocabulary`,
 * `kanji`, `radical`, and `vocabulary`. Note that any attributes called out for the specific subject type behaves
 * differently than the common attribute of the same name.
 *
 * This type is for mixed or unknown subject types; it is a discriminated union based on the subject's `object` key.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type Subject = Types.Subject;
export const Subject = z.toZod<Types.Subject>()(
  z.discriminatedUnion("object", [KanaVocabulary, Kanji, Radical, Vocabulary]),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSubject(value: unknown): value is Subject {
  return z.validate(Subject, value);
}

/**
 * A collection of subjects of mixed or unknown types returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-subjects}
 */
export type SubjectCollection = Types.SubjectCollection;
export const SubjectCollection = z.toZod<Types.SubjectCollection>()(
  z.object({
    ...BaseCollection.shape,
    /** An array of returned subjects of mixed or unknown type. */
    data: z.array(Subject),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSubjectCollection(value: unknown): value is SubjectCollection {
  return z.validate(SubjectCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Subject Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-subjects}
 */
export type SubjectParameters = Types.SubjectParameters;
export const SubjectParameters = z.toZod<Types.SubjectParameters>()(
  z.object({
    ...CollectionParameters.shape,
    /** Return subjects which are or are not hidden from the user-facing application. */
    hidden: z.exactOptional(z.boolean()),
    /** Return subjects at the specified levels. */
    levels: z.exactOptional(z.array(Level)),
    /** Return subjects of the specified slug. */
    slugs: z.exactOptional(z.array(z.string())),
    /** Return subjects of the specified types. */
    types: z.exactOptional(SubjectTuple),
  }),
);
