import { defineRevision } from "../core/index.js";
import assignments from "./assignments.js";
import base from "./base.js";
import { components } from "./http.js";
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
  security: [{ apiToken: [] }],
  tags: [
    {
      name: "Assignments",
      description:
        "Assignments contain information about a user's progress on a particular subject, including their current state and timestamps for various progress milestones.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#assignments" },
    },
    {
      name: "Level Progressions",
      description: "Level progressions contain information about a user's progress through the WaniKani levels.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#level-progressions" },
    },
    {
      name: "Resets",
      description:
        "Users can reset their progress back to any level at or below their current level; each reset records when it was confirmed, and the levels involved.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#resets" },
    },
    {
      name: "Reviews",
      description:
        "Reviews log all the correct and incorrect answers provided through the review interface, for a specific assignment.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#reviews" },
    },
    {
      name: "Review Statistics",
      description:
        "Review statistics summarize the activity recorded in reviews; they sum the number of correct and incorrect answers for both meaning and reading.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#review-statistics" },
    },
    {
      name: "Spaced Repetition Systems",
      description: "The spaced repetition systems that subjects are learned with, and the intervals of their stages.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#spaced-repetition-systems" },
    },
    {
      name: "Study Materials",
      description: "Study materials store user-specific notes and synonyms for a given subject.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#study-materials" },
    },
    {
      name: "Subjects",
      description:
        "Subjects are the radicals, kanji, vocabulary, and kana vocabulary that are learned through lessons and reviews.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#subjects" },
    },
    {
      name: "Summary",
      description:
        "The summary report contains currently available lessons and reviews, and the reviews that will become available in the next 24 hours.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#summary" },
    },
    {
      name: "User",
      description: "The user's account information and preferences.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#user" },
    },
    {
      name: "Voice Actors",
      description: "The voice actors used for vocabulary reading pronunciation audio.",
      externalDocs: { url: "https://docs.api.wanikani.com/20170710/#voice-actors" },
    },
  ],
  components: {
    ...components,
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
