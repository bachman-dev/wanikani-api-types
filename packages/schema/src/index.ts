import v20170710 from "./v20170710/index.js";

/*
This file exports the schema of the recommended (latest) API revision, as `revision`.
Generators should use `revisions` to generate every supported revision.
*/

/** Every supported WaniKani API revision, oldest first; the last one is the latest. */
export const revisions = [v20170710] as const;

export { default as revision } from "./v20170710/index.js";
