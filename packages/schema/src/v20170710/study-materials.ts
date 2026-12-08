import { defineModule } from "../core/index.js";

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
      StudyMaterialUpdatePayload: {
        description: "The payload sent to the WaniKani API when updating study materials.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#update-a-study-material" },
        type: "object",
        "x-partial-of": "#/components/schemas/StudyMaterialBaseData",
      },
      StudyMaterialCreatePayload: {
        description: "The payload sent to the WaniKani API when creating new study materials.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#create-a-study-material" },
        allOf: [
          { $ref: "#/components/schemas/StudyMaterialUpdatePayload" },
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
    },
  },
});
