import type { Components, HeaderRef, ParameterRef, ResponseRef } from "../core/index.js";

/*
Pieces of the HTTP API shared by the revision's paths: its authentication, the headers sent and received with each
request, and its error responses. This isn't a module, since nothing in it is generated into the packages; `components`
is added to the revision's shared components, and the rest is spread into each path.
*/

/** The parameters, headers, responses and security schemes shared by the revision's paths. */
export const components = {
  securitySchemes: {
    apiToken: {
      type: "http",
      scheme: "bearer",
      description:
        "A personal API token, created in the API Tokens section of the WaniKani settings. Every request needs one, sent as `Authorization: Bearer <token>`.",
    },
  },
  parameters: {
    Revision: {
      name: "Wanikani-Revision",
      in: "header",
      description:
        "The API revision the request expects. Requests without it use the `20170710` revision, though it should always be sent.",
      schema: { $ref: "#/components/schemas/ApiRevision" },
    },
    IfNoneMatch: {
      name: "If-None-Match",
      in: "header",
      description:
        "The `ETag` of a previous response; if the resource hasn't changed since, the API responds with `304 Not Modified` and no body. This takes precedence over `If-Modified-Since`.",
      schema: { type: "string" },
    },
    IfModifiedSince: {
      name: "If-Modified-Since",
      in: "header",
      description:
        "The `Last-Modified` time of a previous response, or any other time as an HTTP date (e.g. `Fri, 11 Nov 2011 11:11:11 GMT`); if the resource hasn't changed since, the API responds with `304 Not Modified` and no body.",
      schema: { type: "string" },
    },
    ResourceId: {
      name: "id",
      in: "path",
      required: true,
      description: "The unique identifier of the resource.",
      schema: { $ref: "#/components/schemas/SafeInteger" },
    },
  },
  headers: {
    ETag: {
      description: "Identifies this version of the response; send it as `If-None-Match` to make a conditional request.",
      schema: { type: "string" },
    },
    LastModified: {
      description:
        "When the response's data was last changed, as an HTTP date; send it as `If-Modified-Since` to make a conditional request.",
      schema: { type: "string" },
    },
    RateLimitLimit: {
      description: "The number of requests allowed per minute.",
      schema: { type: "integer" },
    },
    RateLimitRemaining: {
      description: "The number of requests remaining in the current minute.",
      schema: { type: "integer" },
    },
    RateLimitReset: {
      description: "When the current minute's limit resets, in seconds since the Unix epoch.",
      schema: { type: "integer" },
    },
  },
  responses: {
    NotModified: {
      description:
        "The resource hasn't changed since the `ETag` or time sent as `If-None-Match` or `If-Modified-Since`; the response has no body.",
      headers: {
        ETag: { $ref: "#/components/headers/ETag" },
        "Last-Modified": { $ref: "#/components/headers/LastModified" },
      },
    },
    Unauthorized: {
      description: "The API token is missing or invalid.",
      content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } },
    },
    NotFound: {
      description: "The resource doesn't exist, or doesn't belong to the token's user.",
      content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } },
    },
    UnprocessableEntity: {
      description:
        "The request body is invalid, e.g. a property is missing; the error message describes what's wrong, e.g. `param is missing or the value is empty or invalid: study_material`.",
      content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } },
    },
    TooManyRequests: {
      description: "More than the allowed number of requests were made in the current minute.",
      headers: {
        "RateLimit-Limit": { $ref: "#/components/headers/RateLimitLimit" },
        "RateLimit-Remaining": { $ref: "#/components/headers/RateLimitRemaining" },
        "RateLimit-Reset": { $ref: "#/components/headers/RateLimitReset" },
      },
      content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } },
    },
    Error: {
      description:
        "Any other error, such as `403 Forbidden`, `409 Conflict`, `500 Internal Server Error` or `503 Service Unavailable`. Some errors have no body.",
      content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } },
    },
  },
} as const satisfies Components;

/** The parameter in the path of a single resource, e.g. `/assignments/{id}`. */
export const resourceIdParameters: readonly ParameterRef[] = [{ $ref: "#/components/parameters/ResourceId" }];

/** The headers sent with a GET request, which can be made conditional. */
export const getParameters: readonly ParameterRef[] = [
  { $ref: "#/components/parameters/Revision" },
  { $ref: "#/components/parameters/IfNoneMatch" },
  { $ref: "#/components/parameters/IfModifiedSince" },
];

/** The headers sent with a POST or PUT request. */
export const writeParameters: readonly ParameterRef[] = [{ $ref: "#/components/parameters/Revision" }];

/** The headers of a successful response. */
export const responseHeaders: Readonly<Record<string, HeaderRef>> = {
  ETag: { $ref: "#/components/headers/ETag" },
  "Last-Modified": { $ref: "#/components/headers/LastModified" },
  "RateLimit-Limit": { $ref: "#/components/headers/RateLimitLimit" },
  "RateLimit-Remaining": { $ref: "#/components/headers/RateLimitRemaining" },
  "RateLimit-Reset": { $ref: "#/components/headers/RateLimitReset" },
};

/** The error responses of a GET request, besides a `404 Not Found` for a single resource. */
export const getResponses: Readonly<Record<string, ResponseRef>> = {
  304: { $ref: "#/components/responses/NotModified" },
  401: { $ref: "#/components/responses/Unauthorized" },
  429: { $ref: "#/components/responses/TooManyRequests" },
  default: { $ref: "#/components/responses/Error" },
};

/** The error responses of a POST or PUT request, besides a `404 Not Found` for a single resource. */
export const writeResponses: Readonly<Record<string, ResponseRef>> = {
  401: { $ref: "#/components/responses/Unauthorized" },
  422: { $ref: "#/components/responses/UnprocessableEntity" },
  429: { $ref: "#/components/responses/TooManyRequests" },
  default: { $ref: "#/components/responses/Error" },
};

/** The response for a single resource that doesn't exist. */
export const notFoundResponse: Readonly<Record<string, ResponseRef>> = {
  404: { $ref: "#/components/responses/NotFound" },
};
