import { defineModule } from "../core/index.js";
import { getParameters, getResponses, notFoundResponse, resourceIdParameters, responseHeaders } from "./http.js";

export default defineModule({
  components: {
    schemas: {
      Reset: {
        description: [
          "Users can reset their progress back to any level at or below their current level. When they reset to a particular level, all of the assignments and review_statistics at that level or higher are set back to their default state.",
          "",
          "Resets contain information about when those resets happen, the starting level, and the target level.",
        ].join("\n"),
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#resets" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned reset.",
                type: "object",
                required: ["confirmed_at", "created_at", "original_level", "target_level"],
                properties: {
                  confirmed_at: {
                    description: "Timestamp when the user confirmed the reset.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  created_at: {
                    description: "Timestamp when the reset was created.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  original_level: {
                    description: "The user's level before the reset, from `1` to `60`.",
                    $ref: "#/components/schemas/Level",
                  },
                  target_level: {
                    description:
                      "The user's level after the reset, from `1` to `60`. It must be less than or equal to `original_level`.",
                    $ref: "#/components/schemas/Level",
                  },
                },
              },
              id: { description: "A unique number identifying the reset.", $ref: "#/components/schemas/SafeInteger" },
              object: { description: "The kind of object returned.", type: "string", const: "reset" },
            },
          },
        ],
      },
      ResetCollection: {
        description: "A collection of resets returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-resets" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned resets.",
                type: "array",
                items: { $ref: "#/components/schemas/Reset" },
              },
            },
          },
        ],
      },
      ResetParameters: {
        description: "Parameters that can be passed to the WaniKani API to filter a request for a Reset Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-resets" },
        $ref: "#/components/schemas/CollectionParameters",
      },
    },
  },
  paths: {
    "/resets": {
      get: {
        operationId: "getResets",
        tags: ["Resets"],
        summary: "Get all resets",
        description: "Returns a collection of all resets, ordered by ascending `created_at`, 500 at a time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-resets" },
        parameters: getParameters,
        "x-query": "#/components/schemas/ResetParameters",
        responses: {
          200: {
            description: "A page of resets.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/ResetCollection" } } },
          },
          ...getResponses,
        },
      },
    },
    "/resets/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getReset",
        tags: ["Resets"],
        summary: "Get a specific reset",
        description: "Retrieves a specific reset by its `id`.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-reset" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The reset.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/Reset" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
