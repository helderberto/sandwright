import { runRecord as makeRun } from '#/test-support';

import { sinceYesterday } from './since-yesterday.ts';

const NOW = Date.parse('2026-01-10T08:00:00.000Z');
const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };
const hoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const pass = (costUsd: number) => ({ costUsd }) as never;

const merged = makeRun({
  id: 'm1',
  status: 'done',
  batch: MERGE,
  issue: { number: 5, title: 'Dark mode' },
  prUrl: 'https://github.com/o/r/pull/9',
  finishedAt: hoursAgo(3),
  passes: [pass(1), pass(0.5)],
});
const reverted = makeRun({
  id: 'r1',
  status: 'done',
  batch: MERGE,
  issue: { number: 9, title: 'Cache' },
  prUrl: 'https://github.com/o/r/pull/11',
  finishedAt: hoursAgo(6),
  revert: { url: 'https://github.com/o/r/pull/12', reason: 'npm test failed', at: hoursAgo(5) },
});
const old = makeRun({ id: 'old', status: 'done', batch: MERGE, finishedAt: hoursAgo(30) });

describe('sinceYesterday', () => {
  const digest = sinceYesterday({
    runs: [merged, reverted, old],
    sightings: [
      { file: 'a.test.ts', runId: 'm1' },
      { file: 'a.test.ts', runId: 'old' },
      { file: 'b.test.ts', runId: 'old' },
    ],
    now: NOW,
  });

  it('lists the last 24 hours of merges with their pull request', () => {
    expect(digest.merged).toEqual([
      { title: '#5 Dark mode', url: 'https://github.com/o/r/pull/9' },
    ]);
  });

  it('lists reverts with the revert pull request and the failed check', () => {
    expect(digest.reverted).toEqual([
      {
        title: '#9 Cache',
        url: 'https://github.com/o/r/pull/12',
        reason: 'npm test failed',
      },
    ]);
  });

  it('lists each flaky file seen by a recent run once', () => {
    expect(digest.flaky).toEqual(['a.test.ts']);
  });

  it('sums the cost of the recent runs', () => {
    expect(digest.costUsd).toBe(1.5);
  });
});
