import { makeRun } from '#/test-support';

import type { MachineProject } from './machine-types';
import { projectRows } from './project-rows';
import type { IssueQueue, MachineWatch, RunRecord } from './types';

const HOUR = 3_600_000;
const NOW = new Date(2026, 11, 7, 12, 0).getTime();
const at = (hour: number) => new Date(2026, 11, 7, hour).toISOString();

const project = (repo: string, overrides: Partial<MachineProject> = {}): MachineProject => ({
  id: repo.split('/').at(-1) ?? repo,
  repo,
  state: 'watching',
  dailyBudgetMs: null,
  parallel: null,
  ...overrides,
});

const NO_DATA = { runs: [], watches: [], queues: [], now: NOW };

const rowsOf = (
  projects: readonly MachineProject[],
  data: Partial<{
    runs: readonly RunRecord[];
    watches: readonly MachineWatch[];
    queues: readonly IssueQueue[];
  }> = {},
) => projectRows({ projects, data: { ...NO_DATA, ...data } });

describe('projectRows', () => {
  it('lists every configured project, even one without runs', () => {
    const rows = rowsOf([project('/code/alpha'), project('/code/beta')]);

    expect(rows.map((row) => row.name)).toStrictEqual(['alpha', 'beta']);
    expect(rows[0]).toMatchObject({
      id: 'alpha',
      repo: '/code/alpha',
      state: 'watching',
      lastPoll: null,
      strip: [],
      budget: null,
      openPrs: 0,
      attention: 0,
      lastFailure: null,
    });
  });

  it('puts projects needing you first: runs to look at, then spent budgets, then paused', () => {
    const rows = rowsOf(
      [
        project('/code/a-calm'),
        project('/code/b-paused', { state: 'paused' }),
        project('/code/c-spent', { state: 'budget spent' }),
        project('/code/d-stuck'),
      ],
      { runs: [makeRun({ id: 'f', repo: '/code/d-stuck', status: 'failed' })] },
    );

    expect(rows.map((row) => row.name)).toStrictEqual(['d-stuck', 'c-spent', 'b-paused', 'a-calm']);
  });

  it('takes the last poll from when the project issues were last checked', () => {
    const rows = rowsOf([project('/code/alpha')], {
      queues: [{ repo: '/code/alpha', checkedAt: at(11), ready: [], blocked: [] }],
    });

    expect(rows[0]?.lastPoll).toBe(at(11));
  });

  it('keeps a strip of the last 12 finished runs, oldest first', () => {
    const runs = Array.from({ length: 14 }, (_, index) =>
      makeRun({ id: `r${index}`, repo: '/code/alpha', finishedAt: at(index) }),
    );

    const strip = rowsOf([project('/code/alpha')], { runs })[0]?.strip ?? [];

    expect(strip).toHaveLength(12);
    expect(strip[0]?.runId).toBe('r2');
    expect(strip.at(-1)?.runId).toBe('r13');
  });

  it('counts the budget used today by the live watch against its daily cap', () => {
    const rows = rowsOf([project('/code/alpha', { dailyBudgetMs: 4 * HOUR })], {
      watches: [{ batchId: 'w1', nextCheckAt: null, repo: '/code/alpha', dailyBudgetMs: 4 * HOUR }],
      runs: [
        makeRun({
          id: 'a',
          repo: '/code/alpha',
          batchId: 'w1',
          queuedAt: at(8),
          finishedAt: at(9),
        }),
        makeRun({
          id: 'b',
          repo: '/code/alpha',
          batchId: 'other',
          queuedAt: at(8),
          finishedAt: at(10),
        }),
      ],
    });

    expect(rows[0]?.budget).toStrictEqual({ usedMs: HOUR, capMs: 4 * HOUR });
  });

  it('shows the cap with nothing used when no watch runs', () => {
    const rows = rowsOf([project('/code/alpha', { dailyBudgetMs: HOUR })]);

    expect(rows[0]?.budget).toStrictEqual({ usedMs: 0, capMs: HOUR });
  });

  it('counts open pull requests from run records, not merged nor resolved ones', () => {
    const repo = '/code/alpha';
    const rows = rowsOf([project(repo)], {
      runs: [
        makeRun({ id: 'open', repo, prUrl: 'https://x/pull/1' }),
        makeRun({ id: 'again', repo, prUrl: 'https://x/pull/1' }),
        makeRun({ id: 'other', repo, prUrl: 'https://x/pull/2', status: 'running' }),
        makeRun({
          id: 'merged',
          repo,
          prUrl: 'https://x/pull/3',
          batch: { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null },
        }),
        makeRun({ id: 'gone', repo, prUrl: 'https://x/pull/4', resolvedAt: at(9) }),
      ],
    });

    expect(rows[0]?.openPrs).toBe(2);
  });

  it('names the newest failed run, its reason and when', () => {
    const repo = '/code/alpha';
    const rows = rowsOf([project(repo)], {
      runs: [
        makeRun({ id: 'old', repo, status: 'failed', error: 'old', finishedAt: at(8) }),
        makeRun({
          id: 'new',
          repo,
          status: 'failed',
          error: 'pnpm test failed\nmore',
          finishedAt: at(10),
        }),
        makeRun({ id: 'ok', repo, status: 'done', finishedAt: at(11) }),
      ],
    });

    expect(rows[0]?.lastFailure).toMatchObject({
      runId: 'new',
      reason: 'pnpm test failed',
      at: at(10),
    });
  });

  it('gives a failure without an error its status as reason', () => {
    const repo = '/code/alpha';
    const rows = rowsOf([project(repo)], {
      runs: [makeRun({ id: 'x', repo, status: 'interrupted', error: null })],
    });

    expect(rows[0]?.lastFailure?.reason).toBe('interrupted');
  });
});
