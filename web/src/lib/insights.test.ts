import { makeRun } from '#/test-support';

import { insightRows, insightRuns, insightStats, runsBehind } from './insights';

const now = Date.parse('2026-01-10T12:00:00.000Z');
const pass = {
  number: 1,
  reason: 'first',
  prompt: 'x',
  startedAt: '2026-01-10T10:00:00.000Z',
  endedAt: '2026-01-10T10:30:00.000Z',
  costUsd: 1,
} as const;
const batch = { merge: true } as never;
const startedAt = '2026-01-09T10:00:00.000Z';

const firstTry = makeRun({ id: 'a', status: 'done', startedAt, batch, passes: [pass] });
const reworked = makeRun({
  id: 'b',
  status: 'done',
  startedAt,
  batch,
  passes: [pass, { ...pass, number: 2, reason: 'check-failed' }],
});
const failed = makeRun({
  id: 'c',
  status: 'failed',
  startedAt,
  agent: 'other',
  model: 'm2',
  passes: [pass, { ...pass, number: 2, reason: 'review-changes' }],
});

describe('insightRuns', () => {
  it('keeps the finished runs started in the last 7 days', () => {
    const old = makeRun({ id: 'old', status: 'done', startedAt: '2026-01-01T00:00:00.000Z' });
    const running = makeRun({ id: 'live', status: 'running', startedAt });

    const runs = insightRuns({ runs: [firstTry, old, running], project: null, now });

    expect(runs.map((run) => run.id)).toEqual(['a']);
  });

  it('keeps one project', () => {
    const elsewhere = makeRun({ id: 'x', status: 'done', startedAt, repo: '/elsewhere' });

    const runs = insightRuns({ runs: [firstTry, elsewhere], project: '/elsewhere', now });

    expect(runs.map((run) => run.id)).toEqual(['x']);
  });
});

describe('insightStats', () => {
  it('counts merges, cost, rework passes and first tries', () => {
    expect(insightStats([firstTry, reworked, failed])).toEqual({
      finished: 3,
      merged: 2,
      costUsd: 5,
      rework: 2,
      firstTry: 1,
    });
  });

  it('has no cost when no pass reported one', () => {
    const run = makeRun({ status: 'done', passes: [{ ...pass, costUsd: undefined }] });

    expect(insightStats([run]).costUsd).toBeNull();
  });
});

describe('insightRows', () => {
  it('groups by agent and model, the busiest first', () => {
    const rows = insightRows([failed, firstTry, reworked]);

    expect(rows.map(({ agent, model, finished }) => ({ agent, model, finished }))).toEqual([
      { agent: firstTry.agent ?? 'default', model: firstTry.model, finished: 2 },
      { agent: 'other', model: 'm2', finished: 1 },
    ]);
  });

  it('names a run recorded before agents the default agent', () => {
    const run = makeRun({ agent: null, status: 'done' });

    expect(insightRows([run])[0]?.agent).toBe('default');
  });
});

describe('runsBehind', () => {
  const runs = [firstTry, reworked, failed];
  const ids = (metric: Parameters<typeof runsBehind>[0]['metric']) =>
    runsBehind({ runs, metric }).map((run) => run.id);

  it('lists the merged runs behind the merged rate', () => {
    expect(ids('merged')).toEqual(['a', 'b']);
  });

  it('lists every costed run behind the cost', () => {
    expect(ids('cost')).toEqual(['a', 'b', 'c']);
  });

  it('lists the runs sent back behind the rework passes', () => {
    expect(ids('rework')).toEqual(['b', 'c']);
  });

  it('lists the runs merged in one pass behind first try', () => {
    expect(ids('first-try')).toEqual(['a']);
  });
});
