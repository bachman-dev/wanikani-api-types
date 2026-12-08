// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as v from "valibot";

import * as m from "./lang/index.js";
import { BaseCollection, BaseResource, CollectionParameters, DatableString, Level, SafeInteger } from "./base.js";

/**
 * The types of subjects used on WaniKani and its API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectType = Types.SubjectType;
export const SubjectType = v.picklist(["kana_vocabulary", "kanji", "radical", "vocabulary"]);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSubjectType(value: unknown): value is SubjectType {
  return v.is(SubjectType, value);
}

/**
 * A non-empty array of WaniKani subject types.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectTuple = Types.SubjectTuple;
export const SubjectTuple = v.pipe(
  v.tupleWithRest([SubjectType], SubjectType),
  v.checkItems((item, index, array) => array.indexOf(item) === index, m.subjectTupleDuplicate),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSubjectTuple(value: unknown): value is SubjectTuple {
  return v.is(SubjectTuple, value);
}

/**
 * A subject's auxilliary meanings.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectAuxiliaryMeaning = Types.SubjectAuxiliaryMeaning;
export const SubjectAuxiliaryMeaning = v.object({
  /** A singular subject meaning. */
  meaning: v.string(),
  /**
   * Either `whitelist` or `blacklist`. When evaluating user input, whitelisted meanings are used to match for
   * correctness. Blacklisted meanings are used to match for incorrectness.
   */
  type: v.picklist(["blacklist", "whitelist"]),
});

/**
 * Information pertaining to a subject's meaning.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectMeaning = Types.SubjectMeaning;
export const SubjectMeaning = v.object({
  /** Indicates if the meaning is used to evaluate user input for correctness. */
  accepted_answer: v.boolean(),
  /** A singular subject meaning. */
  meaning: v.string(),
  /** Indicates priority in the WaniKani system. */
  primary: v.boolean(),
});

/**
 * The common properties of all subjects on WaniKani.
 *
 * @remarks
 *   This only represents a partial structure of a subject, and it's highly recommended to use one of the child type
 *   definitions that extend this type definition.
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type SubjectBaseData = Types.SubjectBaseData;
export const SubjectBaseData = v.object({
  /** Collection of auxiliary meanings. */
  auxiliary_meanings: v.array(SubjectAuxiliaryMeaning),
  /** Timestamp when the subject was created. */
  created_at: DatableString,
  /** A URL pointing to the page on wanikani.com that provides detailed information about this subject. */
  document_url: v.string(),
  /**
   * Timestamp when the subject was hidden, indicating associated assignments will no longer appear in lessons or
   * reviews and that the subject page is no longer visible on wanikani.com.
   */
  hidden_at: v.nullable(DatableString),
  /**
   * The position that the subject appears in lessons. Note that the value is scoped to the level of the subject, so
   * there are duplicate values across levels.
   */
  lesson_position: SafeInteger,
  /** The level of the subject, from `1` to `60`. */
  level: Level,
  /** The subject's meaning mnemonic. */
  meaning_mnemonic: v.string(),
  /** The subject meanings. */
  meanings: v.array(SubjectMeaning),
  /**
   * The string that is used when generating the document URL for the subject. Radicals use their meaning, downcased.
   * Kanji and vocabulary use their characters.
   */
  slug: v.string(),
  /** Unique identifier of the associated Spaced Repetition System. */
  spaced_repetition_system_id: SafeInteger,
});

/**
 * A PNG image representing a radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalCharacterImagePng = Types.RadicalCharacterImagePng;
export const RadicalCharacterImagePng = v.object({
  /** The content type of the image. */
  content_type: v.literal("image/png"),
  /** Details about the image. Each `content_type` returns a uniquely structured object. */
  metadata: v.object({
    /** Color of the asset in hexadecimal */
    color: v.string(),
    /** Dimension of the asset in pixels */
    dimensions: v.string(),
    /** A name descriptor */
    style_name: v.string(),
  }),
  /** The location of the image. */
  url: v.string(),
});

/**
 * An SVG image representing a radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalCharacterImageSvg = Types.RadicalCharacterImageSvg;
export const RadicalCharacterImageSvg = v.object({
  /** The content type of the image. */
  content_type: v.literal("image/svg+xml"),
  /** Details about the image. Each `content_type` returns a uniquely structured object. */
  metadata: v.object({
    /** The SVG asset contains built-in CSS styling. */
    inline_styles: v.boolean(),
  }),
  /** The location of the image. */
  url: v.string(),
});

/**
 * An image representing a radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalCharacterImage = Types.RadicalCharacterImage;
export const RadicalCharacterImage = v.variant("content_type", [RadicalCharacterImagePng, RadicalCharacterImageSvg]);

/**
 * Data returned only for radical subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type RadicalData = Types.RadicalData;
export const RadicalData = v.object(
  v.entriesFromObjects([
    SubjectBaseData,
    v.object({
      /** An array of numeric identifiers for the kanji that have the radical as a component. */
      amalgamation_subject_ids: v.array(SafeInteger),
      /** A collection of images of the radical. */
      character_images: v.array(RadicalCharacterImage),
      /**
       * Unlike kanji and vocabulary, radicals can have a null value for characters. Not all radicals have a UTF entry,
       * so the radical must be visually represented with an image instead.
       */
      characters: v.nullable(v.string()),
    }),
  ]),
);

/**
 * Information pertaining to a reading of a kanji subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanjiReading = Types.KanjiReading;
export const KanjiReading = v.object({
  /** Indicates if the reading is used to evaluate user input for correctness. */
  accepted_answer: v.boolean(),
  /** Indicates priority in the WaniKani system. */
  primary: v.boolean(),
  /** A singular subject reading. */
  reading: v.string(),
  /** The kanji reading's classfication: `kunyomi`, `nanori`, or `onyomi`. */
  type: v.picklist(["kunyomi", "nanori", "onyomi"]),
});

/**
 * Data returned only for kanji subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanjiData = Types.KanjiData;
export const KanjiData = v.object(
  v.entriesFromObjects([
    SubjectBaseData,
    v.object({
      /** An array of numeric identifiers for the vocabulary that have the kanji as a component. */
      amalgamation_subject_ids: v.array(SafeInteger),
      /** The UTF-8 characters for the subject, including kanji and hiragana. */
      characters: v.string(),
      /**
       * An array of numeric identifiers for the radicals that make up this kanji. Note that these are the subjects that
       * must have passed assignments in order to unlock this subject's assignment.
       */
      component_subject_ids: v.array(SafeInteger),
      /** Meaning hint for the kanji. */
      meaning_hint: v.nullable(v.string()),
      /** Reading hint for the kanji. */
      reading_hint: v.nullable(v.string()),
      /** The kanji's reading mnemonic. */
      reading_mnemonic: v.string(),
      /** Selected readings for the kanji. */
      readings: v.array(KanjiReading),
      /** An array of numeric identifiers for kanji which are visually similar to the kanji in question. */
      visually_similar_subject_ids: v.array(SafeInteger),
    }),
  ]),
);

/**
 * Japanese context sentences for vocabulary, with a corresponding English translation.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyContextSentence = Types.VocabularyContextSentence;
export const VocabularyContextSentence = v.object({
  /** English translation of the sentence. */
  en: v.string(),
  /** Japanese context sentence. */
  ja: v.string(),
});

/**
 * Information pertaining to pronunciation audio for a vocabulary subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyPronunciationAudio = Types.VocabularyPronunciationAudio;
export const VocabularyPronunciationAudio = v.object({
  /** The content type of the audio. Currently the API delivers `audio/mpeg`, `audio/ogg`, and `audio/webm`. */
  content_type: v.picklist(["audio/mpeg", "audio/ogg", "audio/webm"]),
  /** Details about the pronunciation audio. */
  metadata: v.object({
    /** The gender of the voice actor. */
    gender: v.picklist(["female", "male"]),
    /** Vocabulary being pronounced in kana. */
    pronunciation: v.string(),
    /** A unique ID shared between same source pronunciation audio. */
    source_id: SafeInteger,
    /** A unique ID belonging to the voice actor. */
    voice_actor_id: SafeInteger,
    /** Humanized name of the voice actor. */
    voice_actor_name: v.string(),
    /** Description of the voice. */
    voice_description: v.string(),
  }),
  /** The location of the audio. */
  url: v.string(),
});

/**
 * Information pertaining to a reading of a vocabulary subject..
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyReading = Types.VocabularyReading;
export const VocabularyReading = v.object({
  /** Indicates if the reading is used to evaluate user input for correctness. */
  accepted_answer: v.boolean(),
  /** Indicates priority in the WaniKani system. */
  primary: v.boolean(),
  /** A singular subject reading. */
  reading: v.string(),
});

/**
 * Data returned only for vocabulary subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type VocabularyData = Types.VocabularyData;
export const VocabularyData = v.object(
  v.entriesFromObjects([
    SubjectBaseData,
    v.object({
      /** The UTF-8 characters for the subject, including kanji and hiragana. */
      characters: v.string(),
      /**
       * An array of numeric identifiers for the kanji that make up this vocabulary. Note that these are the subjects
       * that must be have passed assignments in order to unlock this subject's assignment.
       */
      component_subject_ids: v.array(SafeInteger),
      /** A collection of context sentences. */
      context_sentences: v.array(VocabularyContextSentence),
      /** Parts of speech. */
      parts_of_speech: v.array(v.string()),
      /** A collection of pronunciation audio. */
      pronunciation_audios: v.array(VocabularyPronunciationAudio),
      /** The vocabulary's reading mnemonic. */
      reading_mnemonic: v.string(),
      /** Selected readings for the vocabulary. */
      readings: v.array(VocabularyReading),
    }),
  ]),
);

/**
 * Data returned only for kana-only vocabulary subjects.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanaVocabularyData = Types.KanaVocabularyData;
export const KanaVocabularyData = v.object(
  v.entriesFromObjects([
    SubjectBaseData,
    v.object({
      /** The UTF-8 characters for the subject, including kanji and hiragana. */
      characters: v.string(),
      /** A collection of context sentences. */
      context_sentences: v.array(VocabularyContextSentence),
      /** Parts of speech. */
      parts_of_speech: v.array(v.string()),
      /** A collection of pronunciation audio. */
      pronunciation_audios: v.array(VocabularyPronunciationAudio),
    }),
  ]),
);

/**
 * A kana-only vocabulary subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type KanaVocabulary = Types.KanaVocabulary;
export const KanaVocabulary = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned kana-only vocabulary. */
      data: KanaVocabularyData,
      /** A unique number identifying the subject. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("kana_vocabulary"),
    }),
  ]),
);

/**
 * A kanji subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type Kanji = Types.Kanji;
export const Kanji = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned kanji. */
      data: KanjiData,
      /** A unique number identifying the subject. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("kanji"),
    }),
  ]),
);

/**
 * A radical subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type Radical = Types.Radical;
export const Radical = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned radical. */
      data: RadicalData,
      /** A unique number identifying the subject. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("radical"),
    }),
  ]),
);

/**
 * A vocabulary subject.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#subjects}
 */
export type Vocabulary = Types.Vocabulary;
export const Vocabulary = v.object(
  v.entriesFromObjects([
    BaseResource,
    v.object({
      /** Data for the returned vocabulary. */
      data: VocabularyData,
      /** A unique number identifying the subject. */
      id: SafeInteger,
      /** The kind of object returned. */
      object: v.literal("vocabulary"),
    }),
  ]),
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
export const Subject = v.variant("object", [KanaVocabulary, Kanji, Radical, Vocabulary]);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSubject(value: unknown): value is Subject {
  return v.is(Subject, value);
}

/**
 * A collection of subjects of mixed or unknown types returned from the WaniKani API.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-subjects}
 */
export type SubjectCollection = Types.SubjectCollection;
export const SubjectCollection = v.object(
  v.entriesFromObjects([
    BaseCollection,
    v.object({
      /** An array of returned subjects of mixed or unknown type. */
      data: v.array(Subject),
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
export function isSubjectCollection(value: unknown): value is SubjectCollection {
  return v.is(SubjectCollection, value);
}

/**
 * Parameters that can be passed to the WaniKani API to filter a request for a Subject Collection.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#get-all-subjects}
 */
export type SubjectParameters = Types.SubjectParameters;
export const SubjectParameters = v.object(
  v.entriesFromObjects([
    CollectionParameters,
    v.object({
      /** Return subjects which are or are not hidden from the user-facing application. */
      hidden: v.exactOptional(v.boolean()),
      /** Return subjects at the specified levels. */
      levels: v.exactOptional(v.array(Level)),
      /** Return subjects of the specified slug. */
      slugs: v.exactOptional(v.array(v.string())),
      /** Return subjects of the specified types. */
      types: v.exactOptional(SubjectTuple),
    }),
  ]),
);
