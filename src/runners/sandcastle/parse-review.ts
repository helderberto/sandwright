import { REVIEW_VERDICT, type Review, type ReviewFinding } from '#/shared';

export const REVIEW_TAG = 'review';

const TAGGED = new RegExp(`<${REVIEW_TAG}>([\\s\\S]*?)</${REVIEW_TAG}>`, 'g');

export const MALFORMED_REVIEW: Review = {
  verdict: REVIEW_VERDICT.changes,
  findings: [
    {
      file: '',
      line: null,
      problem:
        "The reviewer's output was not a valid review, so the run counts as not approved. Check the diff against the task once more.",
    },
  ],
};

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const parseFinding = (value: unknown): ReviewFinding | null => {
  if (!isObject(value) || typeof value.problem !== 'string' || value.problem.trim() === '') {
    return null;
  }
  return {
    file: typeof value.file === 'string' ? value.file : '',
    line: typeof value.line === 'number' && Number.isInteger(value.line) ? value.line : null,
    problem: value.problem.trim(),
  };
};

const parseFindings = (value: unknown): readonly ReviewFinding[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }
  const findings = value.map(parseFinding);
  return findings.every((finding) => finding !== null) ? findings : null;
};

// Anything but a well-formed review counts as changes: a run is never approved by accident.
export const parseReview = (output: string): Review => {
  const last = [...output.matchAll(TAGGED)].at(-1)?.[1];
  const raw = last === undefined ? null : parseJson(last.trim());
  if (!isObject(raw)) {
    return MALFORMED_REVIEW;
  }
  const findings = parseFindings(raw.findings);
  if (findings === null) {
    return MALFORMED_REVIEW;
  }
  if (raw.verdict === REVIEW_VERDICT.approve) {
    return { verdict: REVIEW_VERDICT.approve, findings };
  }
  return raw.verdict === REVIEW_VERDICT.changes && findings.length > 0
    ? { verdict: REVIEW_VERDICT.changes, findings }
    : MALFORMED_REVIEW;
};
