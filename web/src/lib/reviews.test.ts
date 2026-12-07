import { makeRun } from '@/test-support/make-run';

import { filterReviews, groupByFile, reviewRow, reviewState } from './reviews';
import type { ReviewFinding, RunReview } from './types';

const finding: ReviewFinding = { file: 'src/a.ts', line: 3, problem: 'Off by one' };
const changes: RunReview = {
  round: 1,
  at: '2026-01-10T10:05:00.000Z',
  verdict: 'changes',
  findings: [finding],
};
const approve: RunReview = {
  round: 2,
  at: '2026-01-10T10:10:00.000Z',
  verdict: 'approve',
  findings: [],
};

const reviewing = makeRun({
  id: 'r1',
  status: 'running',
  phase: 'reviewing',
  phaseSince: '2026-01-10T10:20:00.000Z',
  reviews: [changes],
});
const approved = makeRun({ id: 'r2', reviews: [changes, approve] });
const asked = makeRun({ id: 'r3', status: 'running', phase: 'working', reviews: [changes] });
const notPassed = makeRun({
  id: 'r4',
  status: 'incomplete',
  error: 'Review not passed',
  reviews: [changes, { ...changes, round: 2, at: '2026-01-10T10:30:00.000Z' }],
});

describe('reviewState', () => {
  it('reads each verdict from the run', () => {
    expect(reviewState(reviewing)).toBe('reviewing');
    expect(reviewState(approved)).toBe('approved');
    expect(reviewState(asked)).toBe('changes');
    expect(reviewState(notPassed)).toBe('notPassed');
  });

  it('is null for a run nobody reviewed', () => {
    expect(reviewState(makeRun())).toBeNull();
  });
});

describe('reviewRow', () => {
  it('counts the round under way, and has no findings yet', () => {
    expect(reviewRow(reviewing)).toMatchObject({
      state: 'reviewing',
      round: 2,
      findings: 0,
      at: '2026-01-10T10:20:00.000Z',
    });
  });

  it("counts the last round's findings, from when it ended", () => {
    expect(reviewRow(notPassed)).toMatchObject({
      state: 'notPassed',
      round: 2,
      findings: 1,
      at: '2026-01-10T10:30:00.000Z',
    });
  });
});

describe('filterReviews', () => {
  const runs = [makeRun(), approved, reviewing, notPassed];

  it('lists reviewed runs only, the latest first', () => {
    expect(filterReviews(runs, null).map(({ run }) => run.id)).toEqual(['r4', 'r1', 'r2']);
  });

  it('keeps the verdict asked for', () => {
    expect(filterReviews(runs, 'notPassed').map(({ run }) => run.id)).toEqual(['r4']);
  });
});

describe('groupByFile', () => {
  it('groups findings by file, in the order they came', () => {
    const other = { file: 'src/b.ts', line: null, problem: 'No tests' };
    const again = { ...finding, line: 9 };

    expect(groupByFile([finding, other, again])).toEqual([
      { file: 'src/a.ts', findings: [finding, again] },
      { file: 'src/b.ts', findings: [other] },
    ]);
  });
});
