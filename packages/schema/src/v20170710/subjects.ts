import { defineModule } from "../core/index.js";
import { getParameters, getResponses, notFoundResponse, resourceIdParameters, responseHeaders } from "./http.js";

export default defineModule({
  components: {
    schemas: {
      SubjectType: {
        description: "The types of subjects used on WaniKani and its API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        "x-type-guard": true,
        type: "string",
        enum: ["kana_vocabulary", "kanji", "radical", "vocabulary"],
      },
      SubjectTuple: {
        description: "A non-empty array of WaniKani subject types.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        "x-type-guard": true,
        type: "array",
        prefixItems: [{ title: "first", $ref: "#/components/schemas/SubjectType" }],
        items: { title: "rest", $ref: "#/components/schemas/SubjectType" },
        minItems: 1,
        uniqueItems: true,
        "x-messages": { uniqueItems: "subjectTupleDuplicate" },
      },
      SubjectAuxiliaryMeaning: {
        description: "A subject's auxilliary meanings.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["meaning", "type"],
        properties: {
          meaning: { description: "A singular subject meaning.", type: "string" },
          type: {
            description:
              "Either `whitelist` or `blacklist`. When evaluating user input, whitelisted meanings are used to match for correctness. Blacklisted meanings are used to match for incorrectness.",
            type: "string",
            enum: ["blacklist", "whitelist"],
          },
        },
      },
      SubjectMeaning: {
        description: "Information pertaining to a subject's meaning.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["accepted_answer", "meaning", "primary"],
        properties: {
          accepted_answer: {
            description: "Indicates if the meaning is used to evaluate user input for correctness.",
            type: "boolean",
          },
          meaning: { description: "A singular subject meaning.", type: "string" },
          primary: { description: "Indicates priority in the WaniKani system.", type: "boolean" },
        },
      },
      SubjectBaseData: {
        description: "The common properties of all subjects on WaniKani.",
        "x-remarks":
          "This only represents a partial structure of a subject, and it's highly recommended to use one of the child type definitions that extend this type definition.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: [
          "auxiliary_meanings",
          "created_at",
          "document_url",
          "hidden_at",
          "lesson_position",
          "level",
          "meaning_mnemonic",
          "meanings",
          "slug",
          "spaced_repetition_system_id",
        ],
        properties: {
          auxiliary_meanings: {
            description: "Collection of auxiliary meanings.",
            type: "array",
            items: { $ref: "#/components/schemas/SubjectAuxiliaryMeaning" },
          },
          created_at: {
            description: "Timestamp when the subject was created.",
            $ref: "#/components/schemas/DatableString",
          },
          document_url: {
            description:
              "A URL pointing to the page on wanikani.com that provides detailed information about this subject.",
            type: "string",
          },
          hidden_at: {
            description:
              "Timestamp when the subject was hidden, indicating associated assignments will no longer appear in lessons or reviews and that the subject page is no longer visible on wanikani.com.",
            oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
          },
          lesson_position: {
            description:
              "The position that the subject appears in lessons. Note that the value is scoped to the level of the subject, so there are duplicate values across levels.",
            $ref: "#/components/schemas/SafeInteger",
          },
          level: { description: "The level of the subject, from `1` to `60`.", $ref: "#/components/schemas/Level" },
          meaning_mnemonic: { description: "The subject's meaning mnemonic.", type: "string" },
          meanings: {
            description: "The subject meanings.",
            type: "array",
            items: { $ref: "#/components/schemas/SubjectMeaning" },
          },
          slug: {
            description:
              "The string that is used when generating the document URL for the subject. Radicals use their meaning, downcased. Kanji and vocabulary use their characters.",
            type: "string",
          },
          spaced_repetition_system_id: {
            description: "Unique identifier of the associated Spaced Repetition System.",
            $ref: "#/components/schemas/SafeInteger",
          },
        },
      },
      RadicalCharacterImagePng: {
        description: "A PNG image representing a radical subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["content_type", "metadata", "url"],
        properties: {
          content_type: { description: "The content type of the image.", type: "string", const: "image/png" },
          metadata: {
            description: "Details about the image. Each `content_type` returns a uniquely structured object.",
            type: "object",
            required: ["color", "dimensions", "style_name"],
            properties: {
              color: { description: "Color of the asset in hexadecimal", type: "string" },
              dimensions: { description: "Dimension of the asset in pixels", type: "string" },
              style_name: { description: "A name descriptor", type: "string" },
            },
          },
          url: { description: "The location of the image.", type: "string" },
        },
      },
      RadicalCharacterImageSvg: {
        description: "An SVG image representing a radical subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["content_type", "metadata", "url"],
        properties: {
          content_type: { description: "The content type of the image.", type: "string", const: "image/svg+xml" },
          metadata: {
            description: "Details about the image. Each `content_type` returns a uniquely structured object.",
            type: "object",
            required: ["inline_styles"],
            properties: {
              inline_styles: { description: "The SVG asset contains built-in CSS styling.", type: "boolean" },
            },
          },
          url: { description: "The location of the image.", type: "string" },
        },
      },
      RadicalCharacterImage: {
        description: "An image representing a radical subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        oneOf: [
          { $ref: "#/components/schemas/RadicalCharacterImagePng" },
          { $ref: "#/components/schemas/RadicalCharacterImageSvg" },
        ],
        discriminator: {
          propertyName: "content_type",
          mapping: {
            "image/png": "#/components/schemas/RadicalCharacterImagePng",
            "image/svg+xml": "#/components/schemas/RadicalCharacterImageSvg",
          },
        },
      },
      RadicalData: {
        description: "Data returned only for radical subjects.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/SubjectBaseData" },
          {
            type: "object",
            required: ["amalgamation_subject_ids", "character_images", "characters"],
            properties: {
              amalgamation_subject_ids: {
                description: "An array of numeric identifiers for the kanji that have the radical as a component.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              character_images: {
                description: "A collection of images of the radical.",
                type: "array",
                items: { $ref: "#/components/schemas/RadicalCharacterImage" },
              },
              characters: {
                description:
                  "Unlike kanji and vocabulary, radicals can have a null value for characters. Not all radicals have a UTF entry, so the radical must be visually represented with an image instead.",
                type: ["string", "null"],
              },
            },
          },
        ],
      },
      KanjiReading: {
        description: "Information pertaining to a reading of a kanji subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["accepted_answer", "primary", "reading", "type"],
        properties: {
          accepted_answer: {
            description: "Indicates if the reading is used to evaluate user input for correctness.",
            type: "boolean",
          },
          primary: { description: "Indicates priority in the WaniKani system.", type: "boolean" },
          reading: { description: "A singular subject reading.", type: "string" },
          type: {
            description: "The kanji reading's classfication: `kunyomi`, `nanori`, or `onyomi`.",
            type: "string",
            enum: ["kunyomi", "nanori", "onyomi"],
          },
        },
      },
      KanjiData: {
        description: "Data returned only for kanji subjects.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/SubjectBaseData" },
          {
            type: "object",
            required: [
              "amalgamation_subject_ids",
              "characters",
              "component_subject_ids",
              "meaning_hint",
              "reading_hint",
              "reading_mnemonic",
              "readings",
              "visually_similar_subject_ids",
            ],
            properties: {
              amalgamation_subject_ids: {
                description: "An array of numeric identifiers for the vocabulary that have the kanji as a component.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              characters: {
                description: "The UTF-8 characters for the subject, including kanji and hiragana.",
                type: "string",
              },
              component_subject_ids: {
                description:
                  "An array of numeric identifiers for the radicals that make up this kanji. Note that these are the subjects that must have passed assignments in order to unlock this subject's assignment.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              meaning_hint: { description: "Meaning hint for the kanji.", type: ["string", "null"] },
              reading_hint: { description: "Reading hint for the kanji.", type: ["string", "null"] },
              reading_mnemonic: { description: "The kanji's reading mnemonic.", type: "string" },
              readings: {
                description: "Selected readings for the kanji.",
                type: "array",
                items: { $ref: "#/components/schemas/KanjiReading" },
              },
              visually_similar_subject_ids: {
                description:
                  "An array of numeric identifiers for kanji which are visually similar to the kanji in question.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
            },
          },
        ],
      },
      VocabularyContextSentence: {
        description: "Japanese context sentences for vocabulary, with a corresponding English translation.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["en", "ja"],
        properties: {
          en: { description: "English translation of the sentence.", type: "string" },
          ja: { description: "Japanese context sentence.", type: "string" },
        },
      },
      VocabularyPronunciationAudio: {
        description: "Information pertaining to pronunciation audio for a vocabulary subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["content_type", "metadata", "url"],
        properties: {
          content_type: {
            description:
              "The content type of the audio. Currently the API delivers `audio/mpeg`, `audio/ogg`, and `audio/webm`.",
            type: "string",
            enum: ["audio/mpeg", "audio/ogg", "audio/webm"],
          },
          metadata: {
            description: "Details about the pronunciation audio.",
            type: "object",
            required: [
              "gender",
              "pronunciation",
              "source_id",
              "voice_actor_id",
              "voice_actor_name",
              "voice_description",
            ],
            properties: {
              gender: { description: "The gender of the voice actor.", type: "string", enum: ["female", "male"] },
              pronunciation: { description: "Vocabulary being pronounced in kana.", type: "string" },
              source_id: {
                description: "A unique ID shared between same source pronunciation audio.",
                $ref: "#/components/schemas/SafeInteger",
              },
              voice_actor_id: {
                description: "A unique ID belonging to the voice actor.",
                $ref: "#/components/schemas/SafeInteger",
              },
              voice_actor_name: { description: "Humanized name of the voice actor.", type: "string" },
              voice_description: { description: "Description of the voice.", type: "string" },
            },
          },
          url: { description: "The location of the audio.", type: "string" },
        },
      },
      VocabularyReading: {
        description: "Information pertaining to a reading of a vocabulary subject..",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        type: "object",
        required: ["accepted_answer", "primary", "reading"],
        properties: {
          accepted_answer: {
            description: "Indicates if the reading is used to evaluate user input for correctness.",
            type: "boolean",
          },
          primary: { description: "Indicates priority in the WaniKani system.", type: "boolean" },
          reading: { description: "A singular subject reading.", type: "string" },
        },
      },
      VocabularyData: {
        description: "Data returned only for vocabulary subjects.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/SubjectBaseData" },
          {
            type: "object",
            required: [
              "characters",
              "component_subject_ids",
              "context_sentences",
              "parts_of_speech",
              "pronunciation_audios",
              "reading_mnemonic",
              "readings",
            ],
            properties: {
              characters: {
                description: "The UTF-8 characters for the subject, including kanji and hiragana.",
                type: "string",
              },
              component_subject_ids: {
                description:
                  "An array of numeric identifiers for the kanji that make up this vocabulary. Note that these are the subjects that must be have passed assignments in order to unlock this subject's assignment.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              context_sentences: {
                description: "A collection of context sentences.",
                type: "array",
                items: { $ref: "#/components/schemas/VocabularyContextSentence" },
              },
              parts_of_speech: {
                description: "Parts of speech.",
                type: "array",
                items: { type: "string" },
              },
              pronunciation_audios: {
                description: "A collection of pronunciation audio.",
                type: "array",
                items: { $ref: "#/components/schemas/VocabularyPronunciationAudio" },
              },
              reading_mnemonic: { description: "The vocabulary's reading mnemonic.", type: "string" },
              readings: {
                description: "Selected readings for the vocabulary.",
                type: "array",
                items: { $ref: "#/components/schemas/VocabularyReading" },
              },
            },
          },
        ],
      },
      KanaVocabularyData: {
        description: "Data returned only for kana-only vocabulary subjects.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/SubjectBaseData" },
          {
            type: "object",
            required: ["characters", "context_sentences", "parts_of_speech", "pronunciation_audios"],
            properties: {
              characters: {
                description: "The UTF-8 characters for the subject, including kanji and hiragana.",
                type: "string",
              },
              context_sentences: {
                description: "A collection of context sentences.",
                type: "array",
                items: { $ref: "#/components/schemas/VocabularyContextSentence" },
              },
              parts_of_speech: {
                description: "Parts of speech.",
                type: "array",
                items: { type: "string" },
              },
              pronunciation_audios: {
                description: "A collection of pronunciation audio.",
                type: "array",
                items: { $ref: "#/components/schemas/VocabularyPronunciationAudio" },
              },
            },
          },
        ],
      },
      KanaVocabulary: {
        description: "A kana-only vocabulary subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned kana-only vocabulary.",
                $ref: "#/components/schemas/KanaVocabularyData",
              },
              id: { description: "A unique number identifying the subject.", $ref: "#/components/schemas/SafeInteger" },
              object: { description: "The kind of object returned.", type: "string", const: "kana_vocabulary" },
            },
          },
        ],
      },
      Kanji: {
        description: "A kanji subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: { description: "Data for the returned kanji.", $ref: "#/components/schemas/KanjiData" },
              id: { description: "A unique number identifying the subject.", $ref: "#/components/schemas/SafeInteger" },
              object: { description: "The kind of object returned.", type: "string", const: "kanji" },
            },
          },
        ],
      },
      Radical: {
        description: "A radical subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: { description: "Data for the returned radical.", $ref: "#/components/schemas/RadicalData" },
              id: { description: "A unique number identifying the subject.", $ref: "#/components/schemas/SafeInteger" },
              object: { description: "The kind of object returned.", type: "string", const: "radical" },
            },
          },
        ],
      },
      Vocabulary: {
        description: "A vocabulary subject.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: { description: "Data for the returned vocabulary.", $ref: "#/components/schemas/VocabularyData" },
              id: { description: "A unique number identifying the subject.", $ref: "#/components/schemas/SafeInteger" },
              object: { description: "The kind of object returned.", type: "string", const: "vocabulary" },
            },
          },
        ],
      },
      Subject: {
        description: [
          "The exact structure of a subject depends on the subject type. The available subject types are `kana_vocabulary`, `kanji`, `radical`, and `vocabulary`. Note that any attributes called out for the specific subject type behaves differently than the common attribute of the same name.",
          "",
          "This type is for mixed or unknown subject types; it is a discriminated union based on the subject's `object` key.",
        ].join("\n"),
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
        "x-type-guard": true,
        oneOf: [
          { $ref: "#/components/schemas/KanaVocabulary" },
          { $ref: "#/components/schemas/Kanji" },
          { $ref: "#/components/schemas/Radical" },
          { $ref: "#/components/schemas/Vocabulary" },
        ],
        discriminator: {
          propertyName: "object",
          mapping: {
            kana_vocabulary: "#/components/schemas/KanaVocabulary",
            kanji: "#/components/schemas/Kanji",
            radical: "#/components/schemas/Radical",
            vocabulary: "#/components/schemas/Vocabulary",
          },
        },
      },
      SubjectCollection: {
        description: "A collection of subjects of mixed or unknown types returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-subjects" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned subjects of mixed or unknown type.",
                type: "array",
                items: { $ref: "#/components/schemas/Subject" },
              },
            },
          },
        ],
      },
      SubjectParameters: {
        description: "Parameters that can be passed to the WaniKani API to filter a request for a Subject Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-subjects" },
        allOf: [
          { $ref: "#/components/schemas/CollectionParameters" },
          {
            type: "object",
            properties: {
              hidden: {
                description: "Return subjects which are or are not hidden from the user-facing application.",
                type: "boolean",
              },
              levels: {
                description: "Return subjects at the specified levels.",
                type: "array",
                items: { $ref: "#/components/schemas/Level" },
              },
              slugs: {
                description: "Return subjects of the specified slug.",
                type: "array",
                items: { type: "string" },
              },
              types: {
                description: "Return subjects of the specified types.",
                $ref: "#/components/schemas/SubjectTuple",
              },
            },
          },
        ],
      },
    },
  },
  paths: {
    "/subjects": {
      get: {
        operationId: "getSubjects",
        tags: ["Subjects"],
        summary: "Get all subjects",
        description: "Returns a collection of all subjects, ordered by ascending `created_at`, 1000 at a time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-subjects" },
        parameters: getParameters,
        "x-query": "#/components/schemas/SubjectParameters",
        responses: {
          200: {
            description: "A page of subjects.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/SubjectCollection" } } },
          },
          ...getResponses,
        },
      },
    },
    "/subjects/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getSubject",
        tags: ["Subjects"],
        summary: "Get a specific subject",
        description: "Retrieves a specific subject by its `id`.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-subject" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The subject.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/Subject" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
