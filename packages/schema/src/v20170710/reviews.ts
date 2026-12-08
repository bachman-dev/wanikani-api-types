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
      Review: {
        description:
          "Reviews log all the correct and incorrect answers provided through the 'Reviews' section of WaniKani. Review records are created when a user answers all the parts of a subject correctly once; some subjects have both meaning or reading parts, and some only have one or the other. Note that reviews are not created for the quizzes in lessons.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#reviews" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned review.",
                type: "object",
                required: [
                  "assignment_id",
                  "created_at",
                  "ending_srs_stage",
                  "incorrect_meaning_answers",
                  "incorrect_reading_answers",
                  "spaced_repetition_system_id",
                  "starting_srs_stage",
                  "subject_id",
                ],
                properties: {
                  assignment_id: {
                    description: "Unique identifier of the associated assignment.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  created_at: {
                    description: "Timestamp when the review was created.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  ending_srs_stage: {
                    description:
                      "The SRS stage interval calculated from the number of correct and incorrect answers, with valid values ranging from `1` to `9`.",
                    $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
                  },
                  incorrect_meaning_answers: {
                    description: "The number of times the user has answered the meaning incorrectly.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  incorrect_reading_answers: {
                    description: "The number of times the user has answered the reading incorrectly.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  spaced_repetition_system_id: {
                    description: "Unique identifier of the associated `spaced_repetition_system`.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  starting_srs_stage: {
                    description: "The starting SRS stage interval, with valid values ranging from `1` to `8`.",
                    $ref: "#/components/schemas/SpacedRepetitionSystemStageNumber",
                  },
                  subject_id: {
                    description: "Unique identifier of the associated subject.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                },
              },
              id: { description: "A unique number identifying the review.", $ref: "#/components/schemas/SafeInteger" },
              object: { description: "The kind of object returned.", type: "string", const: "review" },
            },
          },
        ],
      },
      ReviewCollection: {
        description: "A collection of reviews returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-reviews" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned reviews.",
                type: "array",
                items: { $ref: "#/components/schemas/Review" },
              },
            },
          },
        ],
      },
      ReviewParameters: {
        description: "Parameters that can be passed to the WaniKani API to filter a request for a Review Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-reviews" },
        allOf: [
          { $ref: "#/components/schemas/CollectionParameters" },
          {
            type: "object",
            properties: {
              assignment_ids: {
                description: "Only reviews where `data.assignment_id` matches one of the array values are returned.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              subject_ids: {
                description: "Only reviews where `data.subject_id` matches one of the array values are returned.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
            },
          },
        ],
      },
      ReviewPayload: {
        description: "The payload used in the request to create a new review via the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#create-a-review" },
        type: "object",
        required: ["review"],
        properties: {
          review: {
            description: "A review object with either the `assignment_id` or `subject_id` specified.",
            allOf: [
              {
                type: "object",
                required: ["incorrect_meaning_answers", "incorrect_reading_answers"],
                properties: {
                  incorrect_meaning_answers: {
                    description:
                      "Must be zero or a positive number. This is the number of times the meaning was answered incorrectly.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  incorrect_reading_answers: {
                    description:
                      "Must be zero or a positive number. This is the number of times the reading was answered incorrectly. Note that subjects with a type of `radical` do not quiz on readings. Thus, set this value to `0`.",
                    $ref: "#/components/schemas/SafeInteger",
                  },
                  created_at: {
                    description:
                      "Timestamp when the review was completed. Defaults to the time of the request if omitted from the request body. Must be in the past, but after `assignment.available_at`.",
                    $ref: "#/components/schemas/DatableInput",
                  },
                },
              },
              {
                oneOf: [
                  {
                    type: "object",
                    required: ["assignment_id"],
                    properties: {
                      assignment_id: {
                        description: "Unique identifier of the assignment. This or `subject_id` must be set.",
                        $ref: "#/components/schemas/SafeInteger",
                      },
                      subject_id: {
                        description: "The `subject_id` should not be set at the same time as `assignment_id`.",
                        not: {},
                      },
                    },
                  },
                  {
                    type: "object",
                    required: ["subject_id"],
                    properties: {
                      subject_id: {
                        description: "Unique identifier of the subject. This or `assignment_id` must be set.",
                        $ref: "#/components/schemas/SafeInteger",
                      },
                      assignment_id: {
                        description: "The `assignment_id` should never be set at the same time as `subject_id`.",
                        not: {},
                      },
                    },
                  },
                ],
                "x-messages": { oneOf: "reviewPayloadUnion" },
              },
            ],
            "x-messages": { allOf: "reviewPayloadIntersect" },
          },
        },
      },
      CreatedReview: {
        description: "A created review returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#create-a-review" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/Review" },
          {
            type: "object",
            required: ["resources_updated"],
            properties: {
              resources_updated: {
                description: "The resources updated alongside creating the review.",
                type: "object",
                required: ["assignment", "review_statistic"],
                properties: {
                  assignment: {
                    description: "The updated assignment upon creating the review.",
                    externalDocs: { url: "https://docs.api.wanikani.com/20170710/#assignments" },
                    $ref: "#/components/schemas/Assignment",
                  },
                  review_statistic: {
                    description: "The updated review statistic upon creating the review.",
                    externalDocs: { url: "https://docs.api.wanikani.com/20170710/#review-statistics" },
                    $ref: "#/components/schemas/ReviewStatistic",
                  },
                },
              },
            },
          },
        ],
      },
    },
  },
  paths: {
    "/reviews": {
      get: {
        operationId: "getReviews",
        tags: ["Reviews"],
        summary: "Get all reviews",
        description:
          "Returns a collection of all reviews, ordered by ascending `created_at`, 1000 at a time.\n\nReviews are no longer available; this always returns an empty collection.",
        deprecated: true,
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-reviews" },
        parameters: getParameters,
        "x-query": "#/components/schemas/ReviewParameters",
        responses: {
          200: {
            description: "A page of reviews.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/ReviewCollection" } } },
          },
          ...getResponses,
        },
      },
      post: {
        operationId: "createReview",
        tags: ["Reviews"],
        summary: "Create a review",
        description:
          "Records a review of an assignment or subject, as if done in WaniKani's review sessions; the assignment needs to be available for review. Lesson quizzes aren't recorded with reviews; start the assignment instead.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#create-a-review" },
        parameters: writeParameters,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/ReviewPayload" } } },
        },
        responses: {
          200: {
            description: "The created review, along with the assignment and review statistic it updated.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/CreatedReview" } } },
          },
          ...writeResponses,
        },
      },
    },
    "/reviews/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getReview",
        tags: ["Reviews"],
        summary: "Get a specific review",
        description:
          "Retrieves a specific review by its `id`.\n\nReviews are no longer available; this always responds with `404 Not Found`.",
        deprecated: true,
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-review" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The review.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/Review" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
