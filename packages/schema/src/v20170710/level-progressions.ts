import { defineModule } from "../core/index.js";
import { getParameters, getResponses, notFoundResponse, resourceIdParameters, responseHeaders } from "./http.js";

export default defineModule({
  components: {
    schemas: {
      LevelProgression: {
        description: [
          "Level progressions contain information about a user's progress through the WaniKani levels.",
          "",
          "A level progression is created when a user has met the prerequisites for leveling up, which are:",
          "",
          "- Reach a 90% passing rate on assignments for a user's current level with a `subject_type` of `kanji`. Passed assignments have `data.passed` equal to `true` and a `data.passed_at` that's in the past.",
          "- Have access to the level. Under `/user`, the `data.level` must be less than or equal to `data.subscription.max_level_granted`.",
        ].join("\n"),
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#level-progressions" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned level progression.",
                type: "object",
                required: [
                  "abandoned_at",
                  "completed_at",
                  "created_at",
                  "level",
                  "passed_at",
                  "started_at",
                  "unlocked_at",
                ],
                properties: {
                  abandoned_at: {
                    description:
                      "Timestamp when the user abandons the level. This is primarily used when the user initiates a reset.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  completed_at: {
                    description:
                      "Timestamp when the user burns 100% of the assignments belonging to the associated subject's level.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  created_at: {
                    description: "Timestamp when the level progression is created.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  level: {
                    description: "The level of the progression, with possible values from `1` to `60`.",
                    $ref: "#/components/schemas/Level",
                  },
                  passed_at: {
                    description:
                      "Timestamp, in ISO-8601 format, when the user passes at least 90% of the assignments with a type of `kanji` belonging to the associated subject's level.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  started_at: {
                    description:
                      "Timestamp when the user starts their first lesson of a subject belonging to the level.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  unlocked_at: {
                    description: "Timestamp when the user can access lessons and reviews for the `level`.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                },
              },
              id: {
                description: "A unique number identifying the level progression.",
                $ref: "#/components/schemas/SafeInteger",
              },
              object: { description: "The kind of object returned.", type: "string", const: "level_progression" },
            },
          },
        ],
      },
      LevelProgressionCollection: {
        description: "A collection of level progressions returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-level-progressions" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned level progressions.",
                type: "array",
                items: { $ref: "#/components/schemas/LevelProgression" },
              },
            },
          },
        ],
      },
      LevelProgressionParameters: {
        description:
          "Parameters that can be passed to the WaniKani API to filter a request for a Level Progression Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-level-progressions" },
        $ref: "#/components/schemas/CollectionParameters",
      },
    },
  },
  paths: {
    "/level_progressions": {
      get: {
        operationId: "getLevelProgressions",
        tags: ["Level Progressions"],
        summary: "Get all level progressions",
        description:
          "Returns a collection of all level progressions, ordered by ascending `created_at`, 500 at a time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-level-progressions" },
        parameters: getParameters,
        "x-query": "#/components/schemas/LevelProgressionParameters",
        responses: {
          200: {
            description: "A page of level progressions.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/LevelProgressionCollection" } } },
          },
          ...getResponses,
        },
      },
    },
    "/level_progressions/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getLevelProgression",
        tags: ["Level Progressions"],
        summary: "Get a specific level progression",
        description: "Retrieves a specific level progression by its `id`.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-level-progression" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The level progression.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/LevelProgression" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
