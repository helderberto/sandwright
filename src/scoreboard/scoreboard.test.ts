import { makeRun } from '#/test-support';
import { scoreboard } from './index.ts';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };

const hoursAgo = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();

const pass = (overrides: object = {}) => ({
  number: 1,
  reason: 'first' as const,
  prompt: 'p',
  startedAt: hoursAgo(2),
  endedAt: hoursAgo(1),
  ended: 'done' as const,
  contextSize: null,
  ...overrides,
});

const landed = (overrides: Parameters<typeof makeRun>[0] = {}) =>
  makeRun({ status: 'done', batch: MERGE, startedAt: hoursAgo(2), ...overrides });

describe('scoreboard', () => {
  it('has no rows without runs', () => {
    expect(scoreboard({ runs: [], window: 'all', now: NOW })).toEqual([]);
  });

  it('counts finished runs, merged runs and the merged rate per agent and model', () => {
    const runs = [
      landed({ id: 'a', agent: 'claude-code', model: 'big' }),
      makeRun({
        id: 'b',
        agent: 'claude-code',
        model: 'big',
        status: 'failed',
        startedAt: hoursAgo(2),
      }),
      landed({ id: 'c', agent: 'codex', model: 'gpt-x' }),
    ];

    expect(scoreboard({ runs, window: 'all', now: NOW })).toMatchObject([
      { agent: 'claude-code', model: 'big', finished: 2, merged: 1, mergedRate: 0.5 },
      { agent: 'codex', model: 'gpt-x', finished: 1, merged: 1, mergedRate: 1 },
    ]);
  });

  it('skips runs still in flight', () => {
    const runs = [makeRun({ status: 'running', startedAt: hoursAgo(1), finishedAt: null })];

    expect(scoreboard({ runs, window: 'all', now: NOW })).toEqual([]);
  });

  it('credits a run to the agent and model of its last pass', () => {
    const runs = [
      landed({
        agent: 'claude-code',
        model: 'small',
        passes: [
          pass({ agent: 'claude-code', model: 'small', ended: 'check-failed' }),
          pass({ number: 2, reason: 'check-failed', agent: 'claude-code', model: 'big' }),
        ],
      }),
    ];

    expect(scoreboard({ runs, window: 'all', now: NOW })).toMatchObject([
      { agent: 'claude-code', model: 'big', merged: 1 },
    ]);
  });

  it("falls back to the run's agent and model for passes recorded without them", () => {
    const runs = [landed({ agent: 'codex', model: 'gpt-x', passes: [pass()] })];

    expect(scoreboard({ runs, window: 'all', now: NOW })).toMatchObject([
      { agent: 'codex', model: 'gpt-x' },
    ]);
  });

  it('divides the cost of every pass by the merged runs', () => {
    const runs = [
      landed({ id: 'a', passes: [pass({ costUsd: 1 }), pass({ number: 2, costUsd: 2 })] }),
      landed({ id: 'b', passes: [pass({ costUsd: 3 })] }),
      makeRun({
        id: 'c',
        status: 'failed',
        startedAt: hoursAgo(2),
        passes: [pass({ costUsd: 6 })],
      }),
    ];

    const [row] = scoreboard({ runs, window: 'all', now: NOW });

    expect(row?.costPerMerged).toBe(6);
  });

  it('has no cost per merged run when nothing merged or no pass reported a cost', () => {
    const unmerged = makeRun({
      status: 'failed',
      startedAt: hoursAgo(2),
      passes: [pass({ costUsd: 1 })],
    });

    expect(scoreboard({ runs: [unmerged], window: 'all', now: NOW })[0]?.costPerMerged).toBeNull();
    expect(scoreboard({ runs: [landed()], window: 'all', now: NOW })[0]?.costPerMerged).toBeNull();
  });

  it('counts the passes that redo work: after a failed check or a review', () => {
    const runs = [
      landed({
        passes: [
          pass(),
          pass({ number: 2, reason: 'check-failed' }),
          pass({ number: 3, reason: 'review-changes' }),
          pass({ number: 4, reason: 'handoff' }),
        ],
      }),
    ];

    expect(scoreboard({ runs, window: 'all', now: NOW })[0]?.reworkPasses).toBe(2);
  });

  it('keeps the runs started inside the window', () => {
    const runs = [
      landed({ id: 'new', startedAt: hoursAgo(2) }),
      landed({ id: 'old', startedAt: hoursAgo(30) }),
    ];

    expect(scoreboard({ runs, window: '24h', now: NOW })[0]?.finished).toBe(1);
    expect(scoreboard({ runs, window: '7d', now: NOW })[0]?.finished).toBe(2);
    expect(scoreboard({ runs, window: '1h', now: NOW })).toEqual([]);
  });

  it('lists the agent with the most merged runs first', () => {
    const runs = [
      landed({ id: 'a', model: 'one' }),
      landed({ id: 'b', model: 'two' }),
      landed({ id: 'c', model: 'two' }),
    ];

    expect(scoreboard({ runs, window: 'all', now: NOW }).map(({ model }) => model)).toEqual([
      'two',
      'one',
    ]);
  });

  it('does not count a reverted run as merged', () => {
    const revert = {
      url: 'https://github.com/me/app/pull/9',
      reason: 'broke login',
      at: hoursAgo(1),
    };
    const runs = [landed({ id: 'a' }), landed({ id: 'b', revert })];

    const [row] = scoreboard({ runs, window: 'all', now: NOW });

    expect(row).toMatchObject({ finished: 2, merged: 1, mergedRate: 0.5 });
  });

  it('leaves a run that waits on a person, such as a plan, out of the finished ones', () => {
    const runs = [
      landed({ id: 'a' }),
      makeRun({ id: 'b', status: 'blocked', startedAt: hoursAgo(2) }),
    ];

    const [row] = scoreboard({ runs, window: 'all', now: NOW });

    expect(row).toMatchObject({ finished: 1, merged: 1, mergedRate: 1 });
  });
});
