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
      StudyMaterialBaseData: {
        description:
          "Data found in all study materials whether they are being created/updated, or received from the WaniKani API.",
        "x-remarks":
          "For creating study materials, use {@link StudyMaterialCreatePayload}; for updating study materials, use {@link StudyMaterialUpdatePayload}.",
        type: "object",
        required: ["meaning_note", "meaning_synonyms", "reading_note"],
        properties: {
          meaning_note: {
            description: "Free form note related to the meaning(s) of the associated subject.",
            type: "string",
          },
          meaning_synonyms: {
            description:
              "Synonyms for the meaning of the subject. These are used as additional correct answers during reviews.",
            type: "array",
            items: { type: "string" },
          },
          reading_note: {
            description: "Free form note related to the reading(s) of the associated subject.",
            type: "string",
          },
        },
      },
      StudyMaterial: {
        description:
          "Study materials store user-specific notes and synonyms for a given subject. The records are created as soon as the user enters any study information.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#study-materials" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned study material.",
                allOf: [
                  { $ref: "#/components/schemas/StudyMaterialBaseData" },
                  {
                    type: "object",
                    required: ["created_at", "hidden", "subject_id", "subject_type"],
                    properties: {
                      created_at: {
                        description: "Timestamp when the study material was created.",
                        $ref: "#/components/schemas/DatableString",
                      },
                      hidden: {
                        description:
                          "Indicates if the associated subject has been hidden, preventing it from appearing in lessons or reviews.",
                        type: "boolean",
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
                ],
              },
              id: {
                description: "A unique number identifying the study material.",
                $ref: "#/components/schemas/SafeInteger",
              },
              object: { description: "The kind of object returned.", type: "string", const: "study_material" },
            },
          },
        ],
      },
      StudyMaterialCollection: {
        description: "A collection of study materials returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-study-materials" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned study materials.",
                type: "array",
                items: { $ref: "#/components/schemas/StudyMaterial" },
              },
            },
          },
        ],
      },
      StudyMaterialParameters: {
        description:
          "Parameters that can be passed to the WaniKani API to filter a request for a Study Material Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-study-materials" },
        allOf: [
          { $ref: "#/components/schemas/CollectionParameters" },
          {
            type: "object",
            properties: {
              hidden: {
                description: "Return study materials with a matching value in the `hidden` attribute.",
                type: "boolean",
              },
              subject_ids: {
                description:
                  "Only study material records where `data.subject_id` matches one of the array values are returned.",
                type: "array",
                items: { $ref: "#/components/schemas/SafeInteger" },
              },
              subject_types: {
                description:
                  "Only study material records where `data.subject_type` matches one of the array values are returned.",
                $ref: "#/components/schemas/SubjectTuple",
              },
            },
          },
        ],
      },
      StudyMaterialUpdateData: {
        description: "The properties of a study material that can be set when updating it.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#update-a-study-material" },
        type: "object",
        "x-partial-of": "#/components/schemas/StudyMaterialBaseData",
      },
      StudyMaterialCreateData: {
        description: "The properties of a study material that can be set when creating it.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#create-a-study-material" },
        allOf: [
          { $ref: "#/components/schemas/StudyMaterialUpdateData" },
          {
            type: "object",
            required: ["subject_id"],
            properties: {
              subject_id: {
                description: "Unique identifier of the associated subject.",
                $ref: "#/components/schemas/SafeInteger",
              },
            },
          },
        ],
      },
      StudyMaterialUpdatePayload: {
        description: "The payload sent to the WaniKani API when updating study materials.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#update-a-study-material" },
        type: "object",
        required: ["study_material"],
        properties: {
          study_material: {
            description: "The study material properties to update.",
            $ref: "#/components/schemas/StudyMaterialUpdateData",
          },
        },
      },
      StudyMaterialCreatePayload: {
        description: "The payload sent to the WaniKani API when creating new study materials.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#create-a-study-material" },
        type: "object",
        required: ["study_material"],
        properties: {
          study_material: {
            description: "The properties of the study material to create.",
            $ref: "#/components/schemas/StudyMaterialCreateData",
          },
        },
      },
    },
  },
  paths: {
    "/study_materials": {
      get: {
        operationId: "getStudyMaterials",
        tags: ["Study Materials"],
        summary: "Get all study materials",
        description: "Returns a collection of all study materials, ordered by ascending `created_at`, 500 at a time.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-study-materials" },
        parameters: getParameters,
        "x-query": "#/components/schemas/StudyMaterialParameters",
        responses: {
          200: {
            description: "A page of study materials.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/StudyMaterialCollection" } } },
          },
          ...getResponses,
        },
      },
      post: {
        operationId: "createStudyMaterial",
        tags: ["Study Materials"],
        summary: "Create a study material",
        description: "Creates the study material of a subject; each subject can only have one study material per user.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#create-a-study-material" },
        parameters: writeParameters,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/StudyMaterialCreatePayload" } } },
        },
        responses: {
          200: {
            description: "The created study material.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/StudyMaterial" } } },
          },
          ...writeResponses,
        },
      },
    },
    "/study_materials/{id}": {
      parameters: resourceIdParameters,
      get: {
        operationId: "getStudyMaterial",
        tags: ["Study Materials"],
        summary: "Get a specific study material",
        description: "Retrieves a specific study material by its `id`.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-a-specific-study-material" },
        parameters: getParameters,
        responses: {
          200: {
            description: "The study material.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/StudyMaterial" } } },
          },
          ...getResponses,
          ...notFoundResponse,
        },
      },
      put: {
        operationId: "updateStudyMaterial",
        tags: ["Study Materials"],
        summary: "Update a study material",
        description: "Updates the notes and synonyms of a study material.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#update-a-study-material" },
        parameters: writeParameters,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/StudyMaterialUpdatePayload" } } },
        },
        responses: {
          200: {
            description: "The updated study material.",
            headers: responseHeaders,
            content: { "application/json": { schema: { $ref: "#/components/schemas/StudyMaterial" } } },
          },
          ...writeResponses,
          ...notFoundResponse,
        },
      },
    },
  },
});
