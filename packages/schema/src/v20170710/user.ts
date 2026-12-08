import { defineModule } from "../core/index.js";
import { getParameters, getResponses, responseHeaders, writeParameters, writeResponses } from "./http.js";

export default defineModule({
  components: {
    "x-constants": {
      MIN_LESSON_BATCH_SIZE: {
        description:
          "The minimum batch size for lessons in the WaniKani app; exported for use in lieu of a Magic Number.",
        const: 3,
      },
      MAX_LESSON_BATCH_SIZE: {
        description:
          "The maximum batch size for lessons in the WaniKani app; exported for use in lieu of a Magic Number.",
        const: 10,
      },
    },
    schemas: {
      LessonBatchSizeNumber: {
        description: "A number representing a valid lesson batch size in WaniKani, from `3` to `10`.",
        "x-type-guard": true,
        $ref: "#/components/schemas/SafeInteger",
        "x-minimum-ref": "#/components/x-constants/MIN_LESSON_BATCH_SIZE",
        "x-maximum-ref": "#/components/x-constants/MAX_LESSON_BATCH_SIZE",
      },
      UserPreferences: {
        description: "User settings specific to the WaniKani application.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#user" },
        type: "object",
        required: [
          "default_voice_actor_id",
          "extra_study_autoplay_audio",
          "lessons_autoplay_audio",
          "lessons_batch_size",
          "lessons_presentation_order",
          "reviews_autoplay_audio",
          "reviews_display_srs_indicator",
          "reviews_presentation_order",
        ],
        properties: {
          default_voice_actor_id: {
            description:
              "This is a deprecated user preference. It will always return `1` and cannot be set. It exists only to ensure existing consumers of this API don't break.",
            deprecated: true,
            $ref: "#/components/schemas/SafeInteger",
          },
          extra_study_autoplay_audio: {
            description: "Automatically play pronunciation audio for vocabulary during extra study.",
            type: "boolean",
          },
          lessons_autoplay_audio: {
            description: "Automatically play pronunciation audio for vocabulary during lessons.",
            type: "boolean",
          },
          lessons_batch_size: {
            description: "Number of subjects introduced to the user during lessons before quizzing.",
            $ref: "#/components/schemas/LessonBatchSizeNumber",
          },
          lessons_presentation_order: {
            description:
              "This is a deprecated user preference. It always returns `ascending_level_then_subject`. Setting this preference will do nothing. It exists only to ensure existing consumers of this API don't break.",
            deprecated: true,
            type: "string",
            enum: ["ascending_level_then_shuffled", "ascending_level_then_subject", "shuffled"],
          },
          reviews_autoplay_audio: {
            description: "Automatically play pronunciation audio for vocabulary during reviews.",
            type: "boolean",
          },
          reviews_display_srs_indicator: {
            description:
              "Toggle for display SRS change indicator after a subject has been completely answered during review.",
            type: "boolean",
          },
          reviews_presentation_order: {
            description:
              "The order in which reviews are presented. The options are `lower_levels_first` and `shuffled`.",
            type: "string",
            enum: ["lower_levels_first", "shuffled"],
          },
        },
      },
      User: {
        description: "A user and their status/information on WaniKani.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#user" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "object"],
            properties: {
              data: {
                description: "Data for the returned user.",
                type: "object",
                required: [
                  "current_vacation_started_at",
                  "id",
                  "level",
                  "preferences",
                  "profile_url",
                  "started_at",
                  "subscription",
                  "username",
                ],
                properties: {
                  current_vacation_started_at: {
                    description:
                      "If the user is on vacation, this will be the timestamp of when that vacation started. If the user is not on vacation, this is `null`.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  id: { description: "A user's unique ID string.", type: "string" },
                  level: {
                    description: "The current level of the user. This ignores subscription status.",
                    $ref: "#/components/schemas/Level",
                  },
                  preferences: {
                    description: "User settings specific to the WaniKani application.",
                    $ref: "#/components/schemas/UserPreferences",
                  },
                  profile_url: { description: "The URL to the user's public facing profile page.", type: "string" },
                  started_at: {
                    description: "The signup date for the user.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  subscription: {
                    description: "Details about the user's subscription state.",
                    type: "object",
                    required: ["active", "max_level_granted", "period_ends_at", "type"],
                    properties: {
                      active: {
                        description: "Whether or not the user currently has a paid subscription.",
                        type: "boolean",
                      },
                      max_level_granted: {
                        description: [
                          "The maximum level of content accessible to the user for lessons, reviews, and content review. For unsubscribed/free users, the maximum level is `3`. For subscribed users, this is `60`.",
                          "",
                          "**Any application that uses data from the WaniKani API must respect these access limits.**",
                        ].join("\n"),
                        $ref: "#/components/schemas/Level",
                      },
                      period_ends_at: {
                        description:
                          "The date when the user's subscription period ends. If the user has subscription type `lifetime` or `free` then the value is `null`.",
                        oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                      },
                      type: {
                        description:
                          "The type of subscription the user has. Options are following: `free`, `recurring`, and `lifetime`. A type of `unknown` means the user subscription state isn't exactly known. This is a weird state on WaniKani, should be treated as `free`, and reported to the WaniKani developers.",
                        type: "string",
                        enum: ["free", "lifetime", "recurring", "unknown"],
                      },
                    },
                  },
                  username: { description: "The user's username.", type: "string" },
                },
              },
              object: { description: "The kind of object returned.", type: "string", const: "user" },
            },
          },
        ],
      },
      UserPreferencesPayload: {
        description: "The payload sent to the WaniKani API to update a user's preferences.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#update-user-information" },
        type: "object",
        required: ["user"],
        properties: {
          user: {
            description: "The user object, as part of the payload.",
            type: "object",
            required: ["preferences"],
            properties: {
              preferences: {
                description: "The user preferences to be updated; only those specified in the object will be updated.",
                type: "object",
                "x-partial-of": "#/components/schemas/UserPreferences",
              },
            },
          },
        },
      },
    },
  },
  paths: {
    "/user": {
      get: {
        operationId: "getUser",
        tags: ["User"],
        summary: "Get user information",
        description: "Returns a summary of the user's account and preferences.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-user-information" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The user.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/User" } } },
          },
          ...getResponses,
        },
      },
      put: {
        operationId: "updateUser",
        tags: ["User"],
        summary: "Update user information",
        description: "Updates the user's preferences.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#update-user-information" },
        parameters: writeParameters,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UserPreferencesPayload" } } },
        },
        responses: {
          200: {
            description: "The updated user.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/User" } } },
          },
          ...writeResponses,
        },
      },
    },
  },
});
