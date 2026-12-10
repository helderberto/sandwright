import { runRecord as makeRun } from '#/test-support';

import { buildReport } from './build-report.ts';

const NOW = Date.parse('2026-01-10T08:00:00.000Z');
const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };
const hoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const pass = (costUsd: number) => ({ costUsd }) as never;
const sighting = (runId: string) => ({ runId, branch: 'b', how: 'passed alone' as const });

const merged = makeRun({
  id: 'm1',
  status: 'done',
  batch: MERGE,
  issue: { number: 5, title: 'Dark mode' },
  prUrl: 'https://github.com/o/r/pull/9',
  finishedAt: hoursAgo(3),
  passes: [pass(1), pass(0.5)],
});
const retried = makeRun({
  id: 'm2',
  status: 'done',
  batch: MERGE,
  finishedAt: hoursAgo(2),
  passes: [pass(1), pass(1)],
});
const failed = makeRun({
  id: 'f1',
  status: 'blocked',
  issue: { number: 7, title: 'Search' },
  finishedAt: hoursAgo(4),
});
const followUp = makeRun({
  id: 'h1',
  status: 'done',
  needsYou: ['Check the colours'],
  issue: { number: 8, title: 'Theme' },
  finishedAt: hoursAgo(1),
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

describe('buildReport', () => {
  const report = buildReport({
    runs: [merged, retried, failed, followUp, reverted, old],
    flaky: {
      '/repo': { 'a.test.ts': { sightings: [sighting('m1'), sighting('old')], issue: null } },
    },
    pausedRepos: ['/code/my-app'],
    now: NOW,
  });

  it('lists what needs you: blocked runs, follow-ups, paused projects', () => {
    expect(report.needsYou).toEqual([
      '#7 Search: blocked',
      '#8 Theme: 1 to check by hand',
      'my-app: paused',
    ]);
  });

  it('lists the last 24 hours of merges with their pull requests', () => {
    expect(report.merged.map(({ title, url }) => [title, url])).toEqual([
      ['#5 Dark mode', 'https://github.com/o/r/pull/9'],
      [expect.any(String), null],
    ]);
  });

  it('lists a revert with its pull request and reason, not as a merge', () => {
    expect(report.reverted).toEqual([
      { title: '#9 Cache', url: 'https://github.com/o/r/pull/12', reason: 'npm test failed' },
    ]);
    expect(report.merged.map(({ title }) => title)).not.toContain('#9 Cache');
  });

  it('lists flaky tests seen by a run in the window', () => {
    expect(report.flaky).toEqual(['a.test.ts']);
  });

  it('sums the cost and rates the first-try merges', () => {
    expect(report.costUsd).toBe(3.5);
    expect(report.firstTry).toEqual({ merged: 2, firstTry: 0 });
  });

  it('is empty without runs', () => {
    expect(buildReport({ runs: [], flaky: {}, pausedRepos: [], now: NOW })).toEqual({
      needsYou: [],
      merged: [],
      reverted: [],
      flaky: [],
      costUsd: null,
      firstTry: { merged: 0, firstTry: 0 },
    });
  });
});
