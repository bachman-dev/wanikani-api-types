// This file is generated from @bachman-dev/wanikani-api-schema by `pnpm generate`; do not edit it by hand.

import type * as Types from "@bachman-dev/wanikani-api-types/v20170710";
import * as z from "zod/mini";

import { BaseReport, DatableString, SafeInteger } from "./base.js";

/**
 * Details about subjects listed as available for lessons in the Summary report.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#summary}
 */
export type SummaryInterval = Types.SummaryInterval;
export const SummaryInterval = z.toZod<Types.SummaryInterval>()(
  z.object({
    /**
     * When the paired `subject_ids` are available for lessons. Always beginning of the current hour when the API
     * endpoint is accessed.
     */
    available_at: DatableString,
    /** Collection of unique identifiers for subjects. */
    subject_ids: z.array(SafeInteger),
  }),
);

/**
 * The summary report contains currently available lessons and reviews and the reviews that will become available in the
 * next 24 hours, grouped by the hour.
 *
 * @see {@link https://docs.api.wanikani.com/20170710/#summary}
 */
export type Summary = Types.Summary;
export const Summary = z.toZod<Types.Summary>()(
  z.object({
    ...BaseReport.shape,
    /** Data for the Summary report. */
    data: z.object({
      /** Details about subjects available for lessons. */
      lessons: z.array(SummaryInterval),
      /** Earliest date when the reviews are available. Is `null` when the user has no reviews scheduled. */
      next_reviews_at: z.nullable(DatableString),
      /** Details about subjects available for reviews now and in the next 24 hours by the hour (total of 25 objects). */
      reviews: z.array(SummaryInterval),
    }),
  }),
);

/**
 * A type guard that checks if the given value matches the type predicate.
 *
 * @param value An unknown value
 * @returns A type predicate
 */
// @__NO_SIDE_EFFECTS__
export function isSummary(value: unknown): value is Summary {
  return z.validate(Summary, value);
}
