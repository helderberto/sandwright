import { makeRun } from '@/test-support/make-run';

import { limits } from './limits';
import type { MachineWatch, RunBatch, RunRecord } from './types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NOW = new Date(2026, 11, 7, 12, 0).getTime();
const at = (hour: number, minute = 0) => new Date(2026, 11, 7, hour, minute).toISOString();
const yesterday = (hour: number) => new Date(2026, 11, 6, hour).toISOString();

const batch = (overrides: Partial<RunBatch> = {}): RunBatch => ({
  position: 1,
  size: 1,
  merge: false,
  budgetEndsAt: null,
  budget: null,
  ...overrides,
});

const budgeted = (leftMs: number, totalMs: number | null = 2 * HOUR) =>
  batch({
    budgetEndsAt: new Date(NOW + leftMs).toISOString(),
    budget: totalMs === null ? null : { ms: totalMs, source: 'flag' },
  });

const live = (overrides: Partial<RunRecord> = {}) =>
  makeRun({
    id: 'r1',
    batchId: 'b1',
    repo: '/code/api',
    status: 'running',
    finishedAt: null,
    batch: batch(),
    ...overrides,
  });

const watch = (overrides: Partial<MachineWatch> = {}): MachineWatch => ({
  batchId: 'w1',
  nextCheckAt: null,
  repo: '/code/web',
  dailyBudgetMs: 2 * HOUR,
  ...overrides,
});

const finished = ({ id, from, to }: { id: string; from: string; to: string }) =>
  makeRun({
    id,
    batchId: 'w1',
    repo: '/code/web',
    queuedAt: from,
    startedAt: from,
    finishedAt: to,
  });

describe('limits', () => {
  it('gives a running batch its budget left, with its project', () => {
    expect(
      limits({ runs: [live({ batch: budgeted(80 * MINUTE) })], watches: [], now: NOW }),
    ).toEqual([
      {
        kind: 'batch',
        batchId: 'b1',
        project: 'api',
        level: 'ok',
        text: '1h 20m of 2h 00m left',
        stopped: [],
      },
    ]);
  });

  it('gives the budget left alone when the record lacks the whole budget', () => {
    const [limit] = limits({
      runs: [live({ batch: budgeted(80 * MINUTE, null) })],
      watches: [],
      now: NOW,
    });
    expect(limit).toMatchObject({ level: 'ok', text: '1h 20m left' });
  });

  it('says a batch without a budget runs until the plan limit', () => {
    const [limit] = limits({ runs: [live()], watches: [], now: NOW });
    expect(limit).toMatchObject({
      level: 'none',
      text: 'No time limit: runs until your plan limit',
    });
  });

  it('leaves out the time limit of a watch run without a budget, its daily budget holds it', () => {
    const run = live({ batchId: 'w1', repo: '/code/web' });
    expect(limits({ runs: [run], watches: [watch()], now: NOW })).toEqual([
      expect.objectContaining({ kind: 'watch', batchId: 'w1' }),
    ]);
  });

  it('says a watch run without a budget or a daily budget runs until the plan limit', () => {
    const run = live({ batchId: 'w1', repo: '/code/web' });
    expect(limits({ runs: [run], watches: [watch({ dailyBudgetMs: null })], now: NOW })).toEqual([
      expect.objectContaining({ kind: 'batch', level: 'none' }),
    ]);
  });

  it('marks a budget under a tenth left as nearly out', () => {
    const [limit] = limits({
      runs: [live({ batch: budgeted(11 * MINUTE) })],
      watches: [],
      now: NOW,
    });
    expect(limit).toMatchObject({ level: 'low', text: '11m 00s of 2h 00m left' });
  });

  it('says a budget ran out, with the runs it stopped', () => {
    const stopped = (id: string) =>
      live({
        id,
        status: 'stopped',
        error: 'Budget exceeded',
        finishedAt: at(11),
        batch: budgeted(-HOUR),
      });
    const [limit] = limits({ runs: [stopped('s1'), stopped('s2')], watches: [], now: NOW });
    expect(limit).toMatchObject({
      level: 'out',
      text: 'Budget ran out, stopped 2 runs',
      stopped: ['s1', 's2'],
    });
  });

  it('says a budget ran out while its runs are still stopping', () => {
    const [limit] = limits({ runs: [live({ batch: budgeted(-MINUTE) })], watches: [], now: NOW });
    expect(limit).toMatchObject({ level: 'out', text: 'Budget ran out', stopped: [] });
  });

  it('leaves out a batch that ended within its budget, or whose stopped runs were resolved', () => {
    const runs = [
      live({ status: 'done', finishedAt: at(11), batch: budgeted(HOUR) }),
      live({
        id: 'r2',
        batchId: 'b2',
        status: 'stopped',
        error: 'Budget exceeded',
        finishedAt: at(11),
        resolvedAt: at(11, 30),
        batch: budgeted(-HOUR),
      }),
    ];
    expect(limits({ runs, watches: [], now: NOW })).toEqual([]);
  });

  it('leaves out runs recorded without their batch', () => {
    expect(limits({ runs: [live({ batch: null })], watches: [], now: NOW })).toEqual([]);
  });

  it('gives a watch its daily budget used today and left', () => {
    const runs = [
      finished({ id: 'a', from: at(9), to: at(9, 30) }),
      finished({ id: 'b', from: at(10), to: at(10, 15) }),
      finished({ id: 'y', from: yesterday(22), to: yesterday(23) }),
    ];
    expect(limits({ runs, watches: [watch()], now: NOW })).toEqual([
      {
        kind: 'watch',
        batchId: 'w1',
        project: 'web',
        level: 'ok',
        text: '45m 00s of 2h 00m used today, 1h 15m left',
        stopped: [],
      },
    ]);
  });

  it('marks a daily budget under a tenth left as nearly out', () => {
    const [limit] = limits({
      runs: [finished({ id: 'a', from: at(9), to: at(10, 50) })],
      watches: [watch()],
      now: NOW,
    });
    expect(limit).toMatchObject({
      level: 'low',
      text: '1h 50m of 2h 00m used today, 10m 00s left',
    });
  });

  it('says a daily budget used up waits for tomorrow', () => {
    const [limit] = limits({
      runs: [finished({ id: 'a', from: at(8), to: at(11) })],
      watches: [watch()],
      now: NOW,
    });
    expect(limit).toMatchObject({ level: 'out', text: 'Daily budget used up, waits for tomorrow' });
  });

  it('leaves out a watch without a daily budget', () => {
    expect(limits({ runs: [], watches: [watch({ dailyBudgetMs: null })], now: NOW })).toEqual([]);
  });
});
