import { makeRun } from '#/test-support';

import {
  batchBudget,
  batchMode,
  batchOutcome,
  batchProgress,
  startsCollapsed,
  watchLine,
} from './batch-header';

const now = Date.parse('2026-01-10T12:00:00.000Z');
const HOUR = 3_600_000;

const batch = (overrides: { merge?: boolean; budgetEndsAt?: string | null } = {}) => ({
  position: 1,
  size: 3,
  merge: overrides.merge ?? false,
  budgetEndsAt: overrides.budgetEndsAt ?? null,
  budget: null,
});

describe('batchProgress', () => {
  it('counts finished runs out of all', () => {
    const runs = [
      makeRun({ id: 'a', status: 'done' }),
      makeRun({ id: 'b', status: 'failed' }),
      makeRun({ id: 'c', status: 'running' }),
    ];

    expect(batchProgress(runs)).toEqual({ finished: 2, total: 3, text: '2 of 3 done' });
  });
});

describe('batchBudget', () => {
  it('says how much time is left while the batch runs', () => {
    const ends = new Date(now + HOUR + 12 * 60_000).toISOString();
    const runs = [makeRun({ status: 'running', batch: batch({ budgetEndsAt: ends }) })];

    expect(batchBudget({ runs, now })).toBe('1h 12m left');
  });

  it('says nothing without a budget', () => {
    expect(batchBudget({ runs: [makeRun({ status: 'running', batch: batch() })], now })).toBeNull();
  });

  it('says nothing once the batch finished', () => {
    const ends = new Date(now + HOUR).toISOString();
    const runs = [makeRun({ status: 'done', batch: batch({ budgetEndsAt: ends }) })];

    expect(batchBudget({ runs, now })).toBeNull();
  });
});

describe('batchMode', () => {
  it('says the batch merges when its checks pass', () => {
    expect(batchMode([makeRun({ batch: batch({ merge: true }) })])).toBe('merges');
  });

  it('says the batch waits for review', () => {
    expect(batchMode([makeRun({ batch: batch() })])).toBe('waits for review');
  });

  it('says nothing for runs without a batch record', () => {
    expect(batchMode([makeRun()])).toBeNull();
  });
});

describe('batchOutcome', () => {
  it('counts merged, done and runs needing attention', () => {
    const runs = [
      makeRun({ id: 'a', status: 'done', batch: batch({ merge: true }) }),
      makeRun({ id: 'b', status: 'done', batch: batch({ merge: true }) }),
      makeRun({ id: 'c', status: 'done' }),
      makeRun({
        id: 'd',
        status: 'failed',
        triage: { attention: true, needsYou: null, earlier: [], supersededBy: null },
      }),
    ];

    expect(batchOutcome(runs)).toBe('2 merged · 1 done · 1 needs attention');
  });

  it('names a finished run that no longer needs attention by its status', () => {
    const runs = [makeRun({ status: 'failed', resolvedAt: '2026-01-10T11:00:00.000Z' })];

    expect(batchOutcome(runs)).toBe('1 failed');
  });
});

describe('watchLine', () => {
  const watch = { batchId: 'batch-1', nextCheckAt: null, repo: '/code/app', dailyBudgetMs: null };

  it('says when the watch last checked for issues', () => {
    const queues = [
      { repo: '/code/app', checkedAt: '2026-01-10T11:55:00.000Z', ready: [], blocked: [] },
    ];

    expect(watchLine({ watch, queues, now })).toBe('watching · checked 5m ago');
  });

  it('says only that it watches before its first check', () => {
    expect(watchLine({ watch, queues: [], now })).toBe('watching');
  });
});

describe('startsCollapsed', () => {
  const finishedAt = (hoursAgo: number) => new Date(now - hoursAgo * HOUR).toISOString();

  it('collapses a batch that finished over a day ago', () => {
    const runs = [makeRun({ status: 'done', finishedAt: finishedAt(25) })];

    expect(startsCollapsed({ runs, now, collapseFinished: false, watching: false })).toBe(true);
  });

  it('keeps a batch that finished today open', () => {
    const runs = [makeRun({ status: 'done', finishedAt: finishedAt(2) })];

    expect(startsCollapsed({ runs, now, collapseFinished: false, watching: false })).toBe(false);
  });

  it('collapses any finished batch when the setting asks', () => {
    const runs = [makeRun({ status: 'done', finishedAt: finishedAt(2) })];

    expect(startsCollapsed({ runs, now, collapseFinished: true, watching: false })).toBe(true);
  });

  it('keeps a watching batch open while its runs are finished', () => {
    const runs = [makeRun({ status: 'done', finishedAt: finishedAt(25) })];

    expect(startsCollapsed({ runs, now, collapseFinished: true, watching: true })).toBe(false);
  });

  it('keeps a live batch open', () => {
    const runs = [
      makeRun({ id: 'a', status: 'done', finishedAt: finishedAt(25) }),
      makeRun({ id: 'b', status: 'running', finishedAt: null }),
    ];

    expect(startsCollapsed({ runs, now, collapseFinished: true, watching: false })).toBe(false);
  });
});
