import { defineModule } from "../core/index.js";

export default defineModule({
  components: {
    "x-constants": {
      API_REVISION: {
        description:
          "A constant representing the WaniKani API revision. This will match the revision module being imported from, or the latest revision when importing from the root module.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#revisions-aka-versioning" },
        "x-type-ref": "#/components/schemas/ApiRevision",
        const: "20170710",
      },
      MIN_LEVEL: {
        description: "The minimum level provided by WaniKani; exported for use in lieu of a Magic Number.",
        const: 1,
      },
      MAX_LEVEL: {
        description: "The maximum level provided by WaniKani; exported for use in lieu of a Magic Number.",
        const: 60,
      },
    },
    schemas: {
      ApiRevision: {
        description:
          "All known WaniKani API revisions, created when breaking changes are introduced to the WaniKani API.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#revisions-aka-versioning" },
        "x-type-guard": true,
        type: "string",
        const: "20170710",
      },
      SafeInteger: {
        description: "Items with this type will have their number validated as a safe integer >= 0.",
        type: "integer",
        minimum: 0,
      },
      DatableString: {
        description:
          "A `string` sent to/returned from the WaniKani API that can be converted into a JavaScript `Date` object.",
        "x-remarks":
          "This is a branded type. A `string` can be narrowed to it by validating it with one of the schema library packages (e.g. `@bachman-dev/wanikani-api-valibot`), or by using a type assertion if it's known to be valid.",
        "x-type-guard": true,
        type: "string",
        format: "date-time",
        "x-trim": true,
        "x-brand": true,
      },
      Level: {
        description: "A number representing a level in WaniKani, from `1` to `60`.",
        "x-type-guard": true,
        $ref: "#/components/schemas/SafeInteger",
        "x-minimum-ref": "#/components/x-constants/MIN_LEVEL",
        "x-maximum-ref": "#/components/x-constants/MAX_LEVEL",
      },
      DatableInput: {
        description: "A timestamp sent to the WaniKani API, either as a string or a JavaScript `Date`.",
        "x-inline": true,
        anyOf: [
          { $ref: "#/components/schemas/DatableString" },
          { type: "string", format: "date-time", "x-js-type": "Date" },
        ],
        "x-messages": { anyOf: "dateUnion" },
      },
      BaseResource: {
        description: "The common properties across all Resources from the WaniKani API.",
        "x-remarks": "This is a partial interface; most use cases involve using a reource that extends it.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#response-structure" },
        type: "object",
        required: ["data_updated_at", "url"],
        properties: {
          data_updated_at: {
            description: "For a resource, this is the last time that particular resource was updated.",
            $ref: "#/components/schemas/DatableString",
          },
          url: { description: "The URL of the requested resource.", type: "string" },
        },
      },
      BaseCollection: {
        description: "The common properties across all Collection items from the WaniKani API.",
        "x-remarks": "This is a partial interface; most use cases involve using a reource that extends it.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#response-structure" },
        type: "object",
        required: ["data_updated_at", "object", "pages", "total_count", "url"],
        properties: {
          data_updated_at: {
            description:
              "For collections, this is the timestamp of the most recently updated resource in the specified scope and is not limited by pagination. If no items were returned for the specified scope, then this will be `null`.",
            oneOf: [{ $ref: "#/components/schemas/DatableString" }, { type: "null" }],
          },
          object: { description: "The kind of object returned.", type: "string", const: "collection" },
          pages: {
            description: "Pagination Info for the collection.",
            type: "object",
            required: ["next_url", "per_page", "previous_url"],
            properties: {
              next_url: {
                description: "The URL of the next page of results. If there are no more results, the value is `null`.",
                type: ["string", "null"],
              },
              per_page: {
                description: "Maximum number of items delivered per page for this collection.",
                $ref: "#/components/schemas/SafeInteger",
              },
              previous_url: {
                description:
                  "The URL of the previous page of results. If there are no results at all or no previous page to go to, the value is `null`.",
                type: ["string", "null"],
              },
            },
          },
          total_count: {
            description: "The total number of items in the collection.",
            $ref: "#/components/schemas/SafeInteger",
          },
          url: {
            description:
              "The URL of the request. For collections, that will contain all the filters and options you've passed to the API.",
            type: "string",
          },
        },
      },
      CollectionParameters: {
        description: "Query string parameters that can be sent to any WaniKani API collection endpoint.",
        type: "object",
        properties: {
          ids: {
            description: "Only resources where `data.id` matches one of the array values are returned.",
            type: "array",
            items: { $ref: "#/components/schemas/SafeInteger" },
          },
          page_after_id: {
            description: [
              "Get a collection's next page containing `pages.per_page` resources after the given ID.",
              "",
              "This will take precedence over `page_before_id` if both are specified.",
            ].join("\n"),
            $ref: "#/components/schemas/SafeInteger",
          },
          page_before_id: {
            description: [
              "Get a collection's previous page containing `pages.per_page` resources before the given ID.",
              "",
              "The `page_after_id` parameter takes precedence over this if it is specified alongside this parameter.",
            ].join("\n"),
            $ref: "#/components/schemas/SafeInteger",
          },
          updated_after: {
            description: "Only resources updated after this time are returned.",
            $ref: "#/components/schemas/DatableInput",
          },
        },
      },
      BaseReport: {
        description: "The common properties across all Reports from the WaniKani API",
        "x-remarks": "This is a partial interface; most use cases involve using a reource that extends it.",
        externalDocs: { url: "https://docs.api.wanikani.com/20170710/#response-structure" },
        type: "object",
        required: ["data_updated_at", "object", "url"],
        properties: {
          data_updated_at: {
            description: "The last time the report was updated.",
            $ref: "#/components/schemas/DatableString",
          },
          object: { description: "The kind of object returned.", type: "string", const: "report" },
          url: { description: "The URL of the requested report.", type: "string" },
        },
      },
      ApiError: {
        description: "An error response returned by the WaniKani API.",
        "x-type-guard": true,
        type: "object",
        required: ["code", "error"],
        properties: {
          code: {
            description: "An HTTP status code indicating the type of error.",
            $ref: "#/components/schemas/SafeInteger",
          },
          error: { description: "A message string that describes the error.", type: "string" },
        },
      },
    },
  },
});
