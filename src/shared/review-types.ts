import type { REVIEW_VERDICT } from './constants.ts';

export type ReviewVerdict = (typeof REVIEW_VERDICT)[keyof typeof REVIEW_VERDICT];

// A blocking problem the reviewer found. Agent text: untrusted, and masked before it's shown.
export interface ReviewFinding {
  readonly file: string;
  readonly line: number | null;
  readonly problem: string;
}

export interface Review {
  readonly verdict: ReviewVerdict;
  readonly findings: readonly ReviewFinding[];
}

// Records the review round while the work runs it.
export type TrackReview = (work: () => Promise<Review>) => Promise<Review>;

export interface RunReview extends Review {
  // 1-based, in the order the reviewer ran.
  readonly round: number;
  readonly at: string;
}
