// oxlint-disable oxc/no-barrel-file -- This is the entrypoint for building schema and generators
/**
 * The building blocks for describing the WaniKani API as OpenAPI 3.2 documents, and helpers for writing generators that
 * turn them into type definitions or runtime schema.
 */

export * from "./codegen.js";
export * from "./components.js";
export * from "./docs.js";
export * from "./graph.js";
export * from "./openapi.js";
export * from "./revision.js";
export * from "./shape.js";
export type * from "./shapes.js";
export { default as validateDocument } from "./validate.js";
