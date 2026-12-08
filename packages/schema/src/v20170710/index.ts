import { defineRevision } from "../core/index.js";
import assignments from "./assignments.js";
import base from "./base.js";
import levelProgressions from "./level-progressions.js";
import resets from "./resets.js";
import reviewStatistics from "./review-statistics.js";
import reviews from "./reviews.js";
import spacedRepetitionSystems from "./spaced-repetition-systems.js";
import studyMaterials from "./study-materials.js";
import subjects from "./subjects.js";
import summary from "./summary.js";
import user from "./user.js";
import voiceActors from "./voice-actors.js";

/** The schema of the v20170710 WaniKani API revision. */
export default defineRevision({
  openapi: "3.1.1",
  info: {
    title: "WaniKani API",
    version: "20170710",
    summary: "The WaniKani API, as used by @bachman-dev/wanikani-api-types and its schema libraries.",
  },
  externalDocs: { url: "https://docs.api.wanikani.com/20170710/" },
  servers: [{ url: "https://api.wanikani.com/v2" }],
  components: {
    "x-messages": {
      dateUnion: "Expected either a valid ISO-8601 timestamp string or a JavaScript Date",
      reviewPayloadIntersect:
        "Failed to intersect Review Payload objects; this is usually caused when trying to merge a base object with key/value type conflicts.",
      reviewPayloadUnion:
        "Review Payload must have one and only one of either an assignment_id or subject_id positive integer",
      subjectTupleDuplicate: "Duplicate Subject Type detected in Subject Tuple",
    },
  },
  "x-modules": {
    assignments,
    base,
    "level-progressions": levelProgressions,
    resets,
    "review-statistics": reviewStatistics,
    reviews,
    "spaced-repetition-systems": spacedRepetitionSystems,
    "study-materials": studyMaterials,
    subjects,
    summary,
    user,
    "voice-actors": voiceActors,
  },
});
