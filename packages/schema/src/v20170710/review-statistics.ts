import { defineModule } from "../core/index.js";
import { getParameters, getResponses, notFoundResponse, resourceIdParameters, responseHeaders } from "./http.js";

export default defineModule({
  components: {
    schemas: {
      ReviewStatistic: {
        description: [
          "Review statistics summarize the activity recorded in reviews. They contain sum the number of correct and incorrect answers for both meaning and reading. They track current and maximum streaks of correct answers. They store the overall percentage of correct answers versus total answers.",
          "",
          "A review statistic is created when the user has done their first review on the related subject.",
        ].join("\n"),
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#review-statistics" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned review statistic.",
                type: "object",
                required: [
                  "created_at",
                  "hidden",
                  "meaning_correct",
                  "meaning_current_streak",
                  "meaning_incorrect",
                  "meaning_max_streak",
                  "percentage_correct",
                  "reading_correct",
                  "reading_current_streak",
                  "reading_incorrect",
                  "reading_max_streak",
                  "subject_id",
                  "subject_type",
                ],
                properties: {
                  created_at: {
                    description: "Timestamp when the review statistic was created.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  hidden: {
                    description:
                      "Indicates if the associated subject has been hidden, preventing it from appearing in lessons or reviews.",
                    type: "boolean",
                  },
                  meaning_correct: {
                    description: "Total number of correct answers submitted for the meaning of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  meaning_current_streak: {
                    description:
                      "The current, uninterrupted series of correct answers given for the meaning of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  meaning_incorrect: {
                    description:
                      "Total number of incorrect answers submitted for the meaning of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  meaning_max_streak: {
                    description:
                      "The longest, uninterrupted series of correct answers ever given for the meaning of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  percentage_correct: {
                    description:
                      "The overall correct answer rate by the user for the subject, including both meaning and reading.",
                    type: "number",
                  },
                  reading_correct: {
                    description: "Total number of correct answers submitted for the reading of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  reading_current_streak: {
                    description:
                      "The current, uninterrupted series of correct answers given for the reading of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  reading_incorrect: {
                    description:
                      "Total number of incorrect answers submitted for the reading of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  reading_max_streak: {
                    description:
                      "The longest, uninterrupted series of correct answers ever given for the reading of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  subject_id: {
                    description: "Unique identifier of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  subject_type: {
                    description: "The type of the associated subject.",
                    $ref: "#/components/schemas/SubjectType",
                  },
                },
              },
              id: {
                description: "A unique number identifying the review statistic.",
                $ref: "#/components/schemas/SafeInteger",
              },
              object: { description: "The kind of object returned.", type: "string", const: "review_statistic" },
            },
          },
        ],
      },
      ReviewStatisticCollection: {
        description: "A collection of review statistics returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-review-statistics" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned review statistics.",
                type: "array",
                items: { $ref: "#/components/schemas/ReviewStatistic" },
              },
            },
          },
        ],
      },
      ReviewStatisticParameters: {
        description:
          "Parameters that can be passed to the WaniKani API to filter a request for a Review Statistic Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-review-statistics" },
        allOf: [
          { $ref: "#/components/schemas/CollectionParameters" },
          {
            type: "object",
            properties: {
              hidden: {
                description: "Return review statistics with a matching value in the `hidden` attribute.",
                type: "boolean",
              },
              percentages_greater_than: {
                description: "Return review statistics where the `percentage_correct` is greater than the value.",
                type: "number",
              },
              percentages_less_than: {
                description: "Return review statistics where the `percentage_correct` is less than the value.",
                type: "number",
              },
              subject_ids: {
                description:
                  "Only review statistics where `data.subject_id` matches one of the array values are returned.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              subject_types: {
                description:
                  "Only review statistics where `data.subject_type` matches one of the array values are returned.",
                $ref: "#/components/schemas/SubjectTuple",
              },
            },
          },
        ],
      },
    },
  },
  paths: {
    "/review_statistics": {
      get: {
        operationId: "getReviewStatistics",
        tags: ["Review Statistics"],
        summary: "Get all review statistics",
        description: "Returns a collection of all review statistics, ordered by ascending `created_at`, 500 at a time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-review-statistics" },
        parameters: getParameters,
        "x-query": "#/components/schemas/ReviewStatisticParameters",
        responses: {
          200: {
            description: "A page of review statistics.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/ReviewStatisticCollection" } } },
          },
          ...getResponses,
        },
      },
    },
    "/review_statistics/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getReviewStatistic",
        tags: ["Review Statistics"],
        summary: "Get a specific review statistic",
        description: "Retrieves a specific review statistic by its `id`.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-review-statistic" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The review statistic.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/ReviewStatistic" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
