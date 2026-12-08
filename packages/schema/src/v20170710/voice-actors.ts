import { defineModule } from "../core/index.js";

export default defineModule({
  components: {
    schemas: {
      VoiceActor: {
        description: "Available voice actors used for vocabulary reading pronunciation audio.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#voice-actors" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseResource" },
          {
            type: "object",
            required: ["data", "id", "object"],
            properties: {
              data: {
                description: "Data for the returned voice actor.",
                type: "object",
                required: ["created_at", "description", "gender", "name"],
                properties: {
                  created_at: {
                    description: "Timestamp for when the voice actor was added to WaniKani.",
                    $ref: "#/components/schemas/DatableString",
                  },
                  description: { description: "Details about the voice actor.", type: "string" },
                  gender: {
                    description: "The voice actor's gender, either `male` or `female`.",
                    type: "string",
                    enum: ["female", "male"],
                  },
                  name: { description: "The voice actor's name.", type: "string" },
                },
              },
              id: {
                description: "A unique number identifying the voice actor.",
                $ref: "#/components/schemas/SafeInteger",
              },
              object: { description: "The kind of object returned.", type: "string", const: "voice_actor" },
            },
          },
        ],
      },
      VoiceActorCollection: {
        description: "A collection of voice actors returned from the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-voice-actors" },
        "x-type-guard": true,
        allOf: [
          { $ref: "#/components/schemas/BaseCollection" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: {
                description: "An array of returned voice actors.",
                type: "array",
                items: { $ref: "#/components/schemas/VoiceActor" },
              },
            },
          },
        ],
      },
      VoiceActorParameters: {
        description:
          "Parameters that can be passed to the WaniKani API to filter a request for a Voice Actor Collection.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#get-all-voice-actors" },
        $ref: "#/components/schemas/CollectionParameters",
      },
    },
  },
});
