import { REVIEW_VERDICT, type ReviewFinding, type RunReview } from '#/shared';

const VERDICTS: readonly unknown[] = Object.values(REVIEW_VERDICT);

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isFinding = (value: unknown): value is ReviewFinding =>
  isObject(value) &&
  typeof value.file === 'string' &&
  (value.line === null || isNumber(value.line)) &&
  typeof value.problem === 'string';

const isReview = (value: unknown): value is RunReview =>
  isObject(value) &&
  isNumber(value.round) &&
  typeof value.at === 'string' &&
  VERDICTS.includes(value.verdict) &&
  Array.isArray(value.findings) &&
  value.findings.every(isFinding);

// All or none, like passes: a list with one bad round can't say which round is which.
export const parseReviews = (value: unknown): readonly RunReview[] =>
  Array.isArray(value) && value.every(isReview)
    ? value.map((review: RunReview) => ({
        round: review.round,
        at: review.at,
        verdict: review.verdict,
        findings: review.findings.map(({ file, line, problem }) => ({ file, line, problem })),
      }))
    : [];
