import { RUN_STATUS, type ReviewFinding, type RunRecord } from '#/shared';
import { REVIEW_NOT_PASSED } from './constants.ts';

// Its reviewer still asked for changes when the rounds ran out, and nothing published it since.
export const isReviewNotPassed = (record: RunRecord): boolean =>
  record.status === RUN_STATUS.incomplete &&
  record.error === REVIEW_NOT_PASSED &&
  record.prUrl === null;

// What a continued run's first pass fixes: the findings its reviewer left last.
export const notPassedFindings = (record: RunRecord | null): readonly ReviewFinding[] =>
  record !== null && isReviewNotPassed(record) ? (record.reviews.at(-1)?.findings ?? []) : [];
