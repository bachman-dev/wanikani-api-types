import { defineModule } from "../core/index.js";
import { getParameters, getResponses, notFoundResponse, resourceIdParameters, responseHeaders } from "./http.js";

export default defineModule({
  components: {
    "x-constants": {
      MIN_SRS_STAGE: {
        description: "The minimum SRS Stage Number used in WaniKani's SRS; exported for use in lieu of a Magic Number.",
        const: 0,
      },
      MAX_SRS_REVIEW_STAGE: {
        description:
          "The maximum SRS Stage Number used in WaniKani's reviews; exported for use in lieu of a Magic Number.",
        const: 8,
      },
      MAX_SRS_STAGE: {
        description: "The maximum SRS Stage Number used in WaniKani's SRS; exported for use in lieu of a Magic Number.",
        const: 9,
      },
    },
    schemas: {
      SpacedRepetitionSystemStageNumber: {
        description:
          "A valid WaniKani Spaced Repetition System (SRS) Stage Number, based on the known SRS' on WaniKani and its API.",
        "x-type-guard": true,
        $ref: "#/components/schemas/SafeInteger",
        "x-minimum-ref": "#/components/x-constants/MIN_SRS_STAGE",
        "x-maximum-ref": "#/components/x-constants/MAX_SRS_STAGE",
      },
      SpacedRepetitionSystemStage: {
        description: "An individual Spaced Repetition System (SRS) Stage.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#spaced-repetition-systems" },
        type: "object",
        required: ["interval", "interval_unit", "position"],
        properties: {
          interval: {
            description:
              "The length of time added to the time of review registration, adjusted to the beginning of the hour.",
            oneOf: [{ $ref: "#/components/schemas/SafeInteger" }, { type: "null" }],
          },
          interval_unit: {
            description:
              "Unit of time. Can be the following: `milliseconds`, `seconds`, `minutes`, `hours`, `days`, and `weeks`.",
            type: ["string", "null"],
            enum: ["days", "hours", "milliseconds", "minutes", "seconds", "weeks", null],
          },
          position: {
            description: "The position of the stage within the continuous order.",
            $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
          },
        },
      },
      SpacedRepetitionSystem: {
        description:
          "Available spaced repetition systems used for calculating `srs_stage` changes to Assignments and Reviews. Has relationship with Subjects.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#spaced-repetition-systems" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the return Spaced Repetition System.",
                type: "object",
                required: [
                  "burning_stage_position",
                  "created_at",
                  "description",
                  "name",
                  "passing_stage_position",
                  "stages",
                  "starting_stage_position",
                  "unlocking_stage_position",
                ],
                properties: {
                  burning_stage_position: {
                    description: "`position` of the burning stage.",
                    $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
                  },
                  created_at: {
                    description: "Timestamp when the `spaced_repetition_system` was created.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  description: { description: "Details about the spaced repetition system.", type: "string" },
                  name: { description: "The name of the spaced repetition system.", type: "string" },
                  passing_stage_position: {
                    description: "`position` of the passing stage.",
                    $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
                  },
                  stages: {
                    description: "A collection of stages.",
                    type: "array",
                    items: { $ref: "#/components/schemas/SpacedRepetitionSystemStage" },
                  },
                  starting_stage_position: {
                    description: "`position` of the starting stage.",
                    $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
                  },
                  unlocking_stage_position: {
                    description: "`position` of the unlocking stage.",
                    $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
                  },
                },
              },
              id: {
                description: "A unique number identifying the Spaced Repetition System.",
                $ref: "#/components/schemas/SafeInteger",
              },
              object: {
                description: "The kind of object returned.",
                type: "string",
                const: "spaced_repetition_system",
              },
            },
          },
        ],
      },
      SpacedRepetitionSystemCollection: {
        description: "A collection of Spaced Repetition Systems returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-spaced-repetition-systems" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned Spaced Repetition Systems.",
                type: "array",
                items: { $ref: "#/components/schemas/SpacedRepetitionSystem" },
              },
            },
          },
        ],
      },
      SpacedRepetitionSystemParameters: {
        description:
          "Parameters that can be passed to the WaniKani API to filter a request for a Spaced Repetition System Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-spaced-repetition-systems" },
        $ref: "#/components/schemas/CollectionParameters",
      },
    },
  },
  paths: {
    "/spaced_repetition_systems": {
      get: {
        operationId: "getSpacedRepetitionSystems",
        tags: ["Spaced Repetition Systems"],
        summary: "Get all spaced repetition systems",
        description: "Returns a collection of all spaced repetition systems, ordered by ascending `id`, 500 at a time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-spaced-repetition-systems" },
        parameters: getParameters,
        "x-query": "#/components/schemas/SpacedRepetitionSystemParameters",
        responses: {
          200: {
            description: "A page of spaced repetition systems.",
            headers: responseHeaders,
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/SpacedRepetitionSystemCollection" } },
            },
          },
          ...getResponses,
        },
      },
    },
    "/spaced_repetition_systems/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getSpacedRepetitionSystem",
        tags: ["Spaced Repetition Systems"],
        summary: "Get a specific spaced repetition system",
        description: "Retrieves a specific spaced repetition system by its `id`.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-spaced-repetition-system" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The spaced repetition system.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/SpacedRepetitionSystem" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
