import { defineModule } from "../core/index.js";

export default defineModule({
  components: {
    schemas: {
      SummaryInterval: {
        description: "Details about subjects listed as available for lessons in the Summary report.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#summary" },
        type: "object",
        required: ["available_at", "subject_ids"],
        properties: {
          available_at: {
            description:
              "When the paired `subject_ids` are available for lessons. Always beginning of the current hour when the API endpoint is accessed.",
            $ref: "#/components/schemas/DatableString",
          },
          subject_ids: {
            description: "Collection of unique identifiers for subjects.",
            type: "array",
            items: { $ref: "#/components/schemas/SafeInteger" },
          },
        },
      },
      Summary: {
        description:
          "The summary report contains currently available lessons and reviews and the reviews that will become available in the next 24 hours, grouped by the hour.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#summary" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseReport" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "Data for the Summary report.",
                type: "object",
                required: ["lessons", "next_reviews_at", "reviews"],
                properties: {
                  lessons: {
                    description: "Details about subjects available for lessons.",
                    type: "array",
                    items: { $ref: "#/components/schemas/SummaryInterval" },
                  },
                  next_reviews_at: {
                    description:
                      "Earliest date when the reviews are available. Is `null` when the user has no reviews scheduled.",
                    oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
                  },
                  reviews: {
                    description:
                      "Details about subjects available for reviews now and in the next 24 hours by the hour (total of 25 objects).",
                    type: "array",
                    items: { $ref: "#/components/schemas/SummaryInterval" },
                  },
                },
              },
            },
          },
        ],
      },
    },
  },
});
