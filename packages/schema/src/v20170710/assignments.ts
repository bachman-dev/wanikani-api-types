import { defineModule } from "../core/index.js";
import {
  getParameters,
  getResponses,
  notFoundResponse,
  resourceIdParameters,
  responseHeaders,
  writeParameters,
  writeResponses,
} from "./http.js";

export default defineModule({
  components: {
    schemas: {
      Assignment: {
        description:
          "Assignments contain information about a user's progress on a particular subject, including their current state and timestamps for various progress milestones. Assignments are created when a user has passed all the components of the given subject and the assignment is at or below their current level for the first time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#assignments" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned assignment.",
                type: "object",
                required: [
                  "available_at",
                  "burned_at",
                  "created_at",
                  "hidden",
                  "passed_at",
                  "resurrected_at",
                  "srs_stage",
                  "started_at",
                  "subject_id",
                  "subject_type",
                  "unlocked_at",
                ],
                properties: {
                  available_at: {
                    description: "When the related subject will be available in the user's review queue.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  burned_at: {
                    description: "When the user reaches SRS stage 9 the first time.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  created_at: {
                    description: "When the assignment was created.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  hidden: {
                    description:
                      "Indicates if the associated subject has been hidden, preventing it from appearing in lessons or reviews.",
                    type: "boolean",
                  },
                  passed_at: {
                    description: "When the user reaches SRS stage `5` for the first time.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  resurrected_at: {
                    description: "When the subject is resurrected and placed back in the user's review queue.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  srs_stage: {
                    description:
                      "The current SRS stage interval. The interval range is determined by the related subject's Spaced Repetition System.",
                    $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
                  },
                  started_at: {
                    description: "When the user completes the lesson for the related subject.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  subject_id: {
                    description: "Unique identifier of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  subject_type: {
                    description: "The type of the associated subject.",
                    $ref: "#/components/schemas/SubjectType",
                  },
                  unlocked_at: {
                    description: [
                      "When the related subjects has its prerequisites satisfied and is made available in lessons.",
                      "",
                      "Prerequisites are:",
                      "",
                      "- The subject components have reached SRS stage 5 once (they have been “passed”).",
                      "- The user's level is equal to or greater than the level of the assignment’s subject.",
                    ].join("\n"),
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                },
              },
              id: {
                description: "A unique number identifying the assignment.",
                $ref: "#/components/schemas/SafeInteger",
              },
              object: { description: "The kind of object returned.", type: "string", const: "assignment" },
            },
          },
        ],
      },
      AssignmentCollection: {
        description: "A collection of assignments returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-assignments" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned assignments.",
                type: "array",
                items: { $ref: "#/components/schemas/Assignment" },
              },
            },
          },
        ],
      },
      AssignmentParameters: {
        description:
          "Parameters that can be passed to the WaniKani API to filter a request for an Assignment Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-assignments" },
        allOf: [
          { $ref: "#/components/schemas/CollectionParameters" },
          {
            type: "object",
            properties: {
              available_after: {
                description: "Only assignments available at or after this time are returned.",
                $ref: "#/components/schemas/DatableInput",
              },
              available_before: {
                description: "Only assignments available at or before this time are returned.",
                $ref: "#/components/schemas/DatableInput",
              },
              burned: {
                description:
                  "When set to `true`, returns assignments that have a value in `data.burned_at`. Returns assignments with a `null` `data.burned_at` if `false`.",
                type: "boolean",
              },
              hidden: {
                description: "Return assignments with a matching value in the `hidden` attribute.",
                type: "boolean",
              },
              immediately_available_for_lessons: {
                description: "When set to `true`, returns assignments which are immediately available for lessons.",
                type: "boolean",
                "x-empty-value": true,
              },
              immediately_available_for_review: {
                description: "When set to `true`, returns assignments which are immediately available for review.",
                type: "boolean",
                "x-empty-value": true,
              },
              in_review: {
                description: "When set to `true`, returns assignments which are in the review state.",
                type: "boolean",
                "x-empty-value": true,
              },
              levels: {
                description:
                  "Only assignments where the associated subject level matches one of the array values are returned. Valid values range from `1` to `60`.",
                type: "array",
                items: { $ref: "#/components/schemas/Level" },
              },
              srs_stages: {
                description:
                  "Only assignments where `data.srs_stage` matches one of the array values are returned. Valid values range from `0` to `9`.",
                type: "array",
                items: { $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber" },
              },
              started: {
                description:
                  "When set to `true`, returns assignments that have a value in `data.started_at`. Returns assignments with a `null` `data.started_at` if `false`.",
                type: "boolean",
              },
              subject_ids: {
                description: "Only assignments where `data.subject_id` matches one of the array values are returned.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              subject_types: {
                description: "Only assignments where `data.subject_type` matches one of the array values are returned.",
                $ref: "#/components/schemas/SubjectTuple",
              },
              unlocked: {
                description:
                  "When set to true, returns assignments that have a value in `data.unlocked_at`. Returns assignments with a `null` `data.unlocked_at` if `false`.",
                type: "boolean",
              },
            },
          },
        ],
      },
      AssignmentPayload: {
        description: "The optional payload used in the request to start a new assignment via the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#start-an-assignment" },
        type: "object",
        required: ["assignment"],
        properties: {
          assignment: {
            description: "Specify properties of the Assignment; currently only `started_at` is supported.",
            type: "object",
            properties: {
              started_at: {
                description:
                  "When the assignment was started. Must be greater than or equal to the assignment's `unlocked_at` date.",
                $ref: "#/components/schemas/DatableInput",
              },
            },
          },
        },
      },
    },
  },
  paths: {
    "/assignments": {
      get: {
        operationId: "getAssignments",
        tags: ["Assignments"],
        summary: "Get all assignments",
        description: "Returns a collection of all assignments, ordered by ascending `created_at`, 500 at a time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-assignments" },
        parameters: getParameters,
        "x-query": "#/components/schemas/AssignmentParameters",
        responses: {
          200: {
            description: "A page of assignments.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/AssignmentCollection" } } },
          },
          ...getResponses,
        },
      },
    },
    "/assignments/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getAssignment",
        tags: ["Assignments"],
        summary: "Get a specific assignment",
        description: "Retrieves a specific assignment by its `id`.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-assignment" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The assignment.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/Assignment" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
    },
    "/assignments/{id}/start": {
      parameters: resourceIdParameters,
      put: {
        operationId: "startAssignment",
        tags: ["Assignments"],
        summary: "Start an assignment",
        description:
          "Marks the assignment as started, moving it from lessons to reviews. The assignment's subject level needs to be at most the user's level and `subscription.max_level_granted`, and it needs to be unlocked but not yet started (`srs_stage` of `0`).",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#start-an-assignment" },
        parameters: writeParameters,
        requestBody: {
          required: false,
          content: { "application/json": { schema: { $ref: "#/components/schemas/AssignmentPayload" } } },
        },
        responses: {
          200: {
            description: "The started assignment.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/Assignment" } } },
          },
          ...writeResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
