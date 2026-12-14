import { makeRun } from '#/test-support';

import { formatRate, isSummaryWindow, landedRate, summarizeWindow } from './summary-window';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };

const startedAgo = (hours: number): string => new Date(NOW - hours * 3_600_000).toISOString();

describe('isSummaryWindow', () => {
  it('accepts 1h, 24h, 7d and all only', () => {
    expect(['1h', '24h', '7d', 'all', '30d', ''].map(isSummaryWindow)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('summarizeWindow', () => {
  const runs = [
    makeRun({ id: 'a', status: 'done', startedAt: startedAgo(0.5) }),
    makeRun({ id: 'b', status: 'failed', startedAt: startedAgo(2) }),
    makeRun({ id: 'c', status: 'done', startedAt: startedAgo(30) }),
    makeRun({ id: 'd', status: 'failed', startedAt: startedAgo(24 * 10) }),
    makeRun({ id: 'e', status: 'running', startedAt: startedAgo(48), finishedAt: null }),
    makeRun({
      id: 'f',
      status: 'queued',
      startedAt: null,
      queuedAt: startedAgo(72),
      finishedAt: null,
    }),
  ];

  it('counts done and attention for runs started in the window', () => {
    expect(summarizeWindow({ runs, window: '1h', now: NOW })).toMatchObject({
      done: 1,
      attention: 0,
    });
    expect(summarizeWindow({ runs, window: '24h', now: NOW })).toMatchObject({
      done: 1,
      attention: 1,
    });
    expect(summarizeWindow({ runs, window: '7d', now: NOW })).toMatchObject({
      done: 2,
      attention: 1,
    });
    expect(summarizeWindow({ runs, window: 'all', now: NOW })).toMatchObject({
      done: 2,
      attention: 2,
    });
  });

  it('always counts running and queued, whatever the window', () => {
    expect(summarizeWindow({ runs, window: '1h', now: NOW })).toMatchObject({
      running: 1,
      queued: 1,
    });
  });

  it('gives the landed rate for runs finished in the window', () => {
    const landed = [
      makeRun({ id: 'm1', status: 'done', batch: MERGE, startedAt: startedAgo(1) }),
      makeRun({ id: 'm2', status: 'done', batch: MERGE, startedAt: startedAgo(100) }),
      makeRun({ id: 'x', status: 'failed', startedAt: startedAgo(1) }),
    ];
    expect(summarizeWindow({ runs: landed, window: '24h', now: NOW }).landed).toEqual({
      merged: 1,
      finished: 2,
    });
  });
});

describe('landedRate', () => {
  it('counts merged runs out of finished ones, leaving active runs out', () => {
    expect(
      landedRate([
        makeRun({ id: 'm', status: 'done', batch: MERGE }),
        makeRun({ id: 'd', status: 'done' }),
        makeRun({ id: 'f', status: 'failed' }),
        makeRun({ id: 'r', status: 'running', finishedAt: null }),
      ]),
    ).toEqual({ merged: 1, finished: 3 });
  });

  it('does not count a merged run that was reverted', () => {
    const revert = {
      url: 'https://github.com/a/b/pull/9',
      reason: 'red',
      at: '2026-01-01T00:00:00Z',
    };

    expect(
      landedRate([
        makeRun({ id: 'm', status: 'done', batch: MERGE }),
        makeRun({ id: 'x', status: 'done', batch: MERGE, revert }),
      ]),
    ).toEqual({ merged: 1, finished: 2 });
  });

  it('is empty with nothing finished', () => {
    expect(landedRate([])).toEqual({ merged: 0, finished: 0 });
  });
});

describe('formatRate', () => {
  it('shows a whole percentage', () => {
    expect(formatRate({ merged: 2, finished: 3 })).toBe('67%');
  });

  it('shows a dash when nothing finished', () => {
    expect(formatRate({ merged: 0, finished: 0 })).toBe('–');
  });
});
