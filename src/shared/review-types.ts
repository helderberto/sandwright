import type { REVIEW_VERDICT } from './constants.ts';
import type { FailFirstResult } from './fail-first-types.ts';
import type { PullRef } from './pull-types.ts';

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

// The author's answer to one comment: finding is its 1-based place among the review's findings.
// Agent text: untrusted, and masked before it's posted.
export interface Reply {
  readonly finding: number;
  readonly fixed: boolean;
  readonly text: string;
}

// A review the host put on the run's pull request. comments holds one id per finding, in order,
// null for a finding that has no thread of its own.
export interface PostedReview {
  readonly pull: PullRef;
  readonly comments: readonly (number | null)[];
}

export interface ReviewPost {
  readonly review: Review;
  // The author's answers to the previous round's comments.
  readonly replies: readonly Reply[];
  readonly previous: PostedReview | null;
  readonly failFirst?: FailFirstResult;
}

// Posts the review on the pull request, from the host. Resolves to what it posted, or null when
// the run keeps the in-sandbox review: nothing to post on, or a push or a gh call failed.
export type PostReview = (post: ReviewPost) => Promise<PostedReview | null>;
