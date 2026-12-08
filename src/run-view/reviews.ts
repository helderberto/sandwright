import type { ReviewFinding, RunRecord, RunStatus } from './types.ts';

export type ReviewState = 'reviewing' | 'approved' | 'changes' | 'notPassed';

export const REVIEW_STATES: readonly ReviewState[] = [
  'reviewing',
  'approved',
  'changes',
  'notPassed',
];

export const REVIEW_LABELS: Readonly<Record<ReviewState, string>> = {
  reviewing: 'Reviewing',
  approved: 'Approved',
  changes: 'Changes requested',
  notPassed: 'Not passed',
};

// Mirrors REVIEW_ROUNDS in the runner: rounds before a run with findings goes to you.
export const REVIEW_ROUNDS = 2;

export interface ReviewRow {
  readonly run: RunRecord;
  readonly state: ReviewState;
  readonly round: number;
  readonly findings: number;
  readonly at: string;
}

export interface FileFindings {
  readonly file: string;
  readonly findings: readonly ReviewFinding[];
}

const LIVE: readonly RunStatus[] = ['queued', 'running', 'paused'];

const isReviewing = (run: RunRecord) => LIVE.includes(run.status) && run.phase === 'reviewing';

export const reviewState = (run: RunRecord): ReviewState | null => {
  if (isReviewing(run)) {
    return 'reviewing';
  }
  const last = run.reviews.at(-1);
  if (last === undefined) {
    return null;
  }
  if (run.status === 'incomplete' && run.error?.startsWith('Review not passed') === true) {
    return 'notPassed';
  }
  return last.verdict === 'approve' ? 'approved' : 'changes';
};

export const reviewRow = (run: RunRecord): ReviewRow | null => {
  const state = reviewState(run);
  if (state === null) {
    return null;
  }
  const last = run.reviews.at(-1);
  if (state === 'reviewing') {
    const at = run.phaseSince ?? run.startedAt ?? run.queuedAt;
    return { run, state, round: run.reviews.length + 1, findings: 0, at };
  }
  return {
    run,
    state,
    round: run.reviews.length,
    findings: last?.findings.length ?? 0,
    at: last?.at ?? run.queuedAt,
  };
};

export const filterReviews = (
  runs: readonly RunRecord[],
  verdict: ReviewState | null,
): readonly ReviewRow[] =>
  runs
    .flatMap((run) => {
      const row = reviewRow(run);
      return row === null || (verdict !== null && row.state !== verdict) ? [] : [row];
    })
    .toSorted((a, b) => b.at.localeCompare(a.at));

export const groupByFile = (findings: readonly ReviewFinding[]): readonly FileFindings[] =>
  [...Map.groupBy(findings, (finding) => finding.file)].map(([file, grouped]) => ({
    file,
    findings: grouped,
  }));
