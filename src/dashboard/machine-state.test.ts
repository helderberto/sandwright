import { projectId } from '#/projects';
import { newBatch, type BatchFile } from '#/batches';
import type { BatchQueue } from '#/batch-queue';
import type { IssueQueue } from '#/queue';
import { machineState } from './machine-state.ts';

const watch = (overrides: Partial<BatchFile> = {}): BatchFile => ({
  ...newBatch({
    id: '20261207-0900',
    pid: 4242,
    cwd: '/home/me/app',
    argv: ['run', '--issues', '--watch'],
    options: { parallel: 2, merge: false, budgetMs: null, watch: true },
    runIds: [],
    resume: null,
    now: '2026-12-07T09:00:00.000Z',
  }),
  nextCheckAt: '2026-12-07T09:05:00.000Z',
  ...overrides,
});

const alive = () => true;

const refusal = {
  at: '2026-12-09T10:00:00.000Z',
  kind: 'refused',
  reason: 'bad token',
  peer: '203.0.113.9',
} as const;

const usage = {
  recordedAt: '2026-12-07T08:48:00.000Z',
  fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T12:00:00.000Z' },
  sevenDay: null,
};

const queue: IssueQueue = {
  repo: '/home/me/app',
  checkedAt: '2026-12-07T09:00:00.000Z',
  ready: [{ number: 7, title: 'Sort', url: 'https://x/7', priority: 'high', blockers: [] }],
  blocked: [],
};

const batchQueue: BatchQueue = {
  repo: '/home/me/app',
  runner: 4242,
  batches: [
    {
      id: 'a1b2c3',
      repo: '/home/me/app',
      argv: ['run', '--pr', '7'],
      addedAt: '2026-12-07T09:00:00.000Z',
    },
  ],
};

describe('machineState', () => {
  const base = {
    maxAgents: null,
    defaults: {},
    batches: [],
    isAlive: alive,
    usage: null,
    queues: [],
    batchQueues: [],
  };

  it('carries the flaky sightings, none by default', () => {
    const flaky = [{ file: 'a.test.ts', runId: 'r1' }];
    expect(machineState({ ...base, flaky }).flaky).toEqual(flaky);
    expect(machineState(base).flaky).toEqual([]);
  });

  it('carries the failing readiness checks, none by default', () => {
    const failing = [{ name: 'gh', ok: false as const, reason: 'not signed in' }];
    expect(machineState({ ...base, failing }).failing).toEqual(failing);
    expect(machineState(base).failing).toEqual([]);
  });

  it('gives the agent cap, the run defaults, each live watch with its next check, the plan usage and the queues', () => {
    const defaults = { parallel: 3, model: 'claude-opus-5-5' };
    expect(
      machineState({
        machineName: 'laptop',
        theme: 'dracula',
        maxAgents: 4,
        defaults,
        batches: [watch()],
        isAlive: alive,
        usage,
        queues: [queue],
        batchQueues: [batchQueue],
        refusals: [refusal],
      }),
    ).toEqual({
      machineName: 'laptop',
      theme: 'dracula',
      maxAgents: 4,
      defaults,
      watches: [
        {
          batchId: '20261207-0900',
          nextCheckAt: '2026-12-07T09:05:00.000Z',
          repo: '/home/me/app',
          dailyBudgetMs: null,
        },
      ],
      usage,
      queues: [queue],
      projects: [],
      batchQueues: [batchQueue],
      refusals: [refusal],
      flaky: [],
      failing: [],
    });
  });

  it('names each watched project by an id for its pause and resume routes', () => {
    const project = { repo: '/me/app', state: 'paused', dailyBudgetMs: null, parallel: 2 } as const;

    expect(
      machineState({
        maxAgents: null,
        defaults: {},
        batches: [],
        isAlive: alive,
        usage: null,
        queues: [],
        projects: [project],
        batchQueues: [],
      }).projects,
    ).toEqual([{ ...project, id: projectId('/me/app') }]);
  });

  it('reads the daily budget and the repo from the arguments the watch started with', () => {
    const batch = watch({
      argv: ['run', '--issues', '--watch', '--daily-budget', '2h', '--repo', 'api'],
    });
    expect(
      machineState({
        maxAgents: null,
        defaults: {},
        batches: [batch],
        isAlive: alive,
        usage: null,
        queues: [],
        batchQueues: [],
      }).watches[0],
    ).toMatchObject({ repo: '/home/me/app/api', dailyBudgetMs: 2 * 60 * 60 * 1000 });
  });

  it('reads the daily budget from arguments kept without the run command', () => {
    const batch = watch({ argv: ['--issues', '--watch', '--daily-budget', '2h'] });
    expect(
      machineState({
        maxAgents: null,
        defaults: {},
        batches: [batch],
        isAlive: alive,
        usage: null,
        queues: [],
        batchQueues: [],
      }).watches[0],
    ).toMatchObject({ dailyBudgetMs: 2 * 60 * 60 * 1000 });
  });

  it('reads no daily budget from arguments it cannot parse', () => {
    const batch = watch({ argv: ['--daily-budget', 'soon'] });
    expect(
      machineState({
        maxAgents: null,
        defaults: {},
        batches: [batch],
        isAlive: alive,
        usage: null,
        queues: [],
        batchQueues: [],
      }).watches[0],
    ).toMatchObject({ repo: '/home/me/app', dailyBudgetMs: null });
  });

  it.each([
    ['a batch that is not a watch', watch({ options: { ...watch().options, watch: false } })],
    ['an ended watch', watch({ endedAt: '2026-12-07T10:00:00.000Z' })],
    ['a stopped watch', watch({ stopped: true })],
  ])('leaves out %s', (_, batch) => {
    expect(
      machineState({
        maxAgents: null,
        defaults: {},
        batches: [batch],
        isAlive: alive,
        usage: null,
        queues: [],
        batchQueues: [],
      }).watches,
    ).toEqual([]);
  });

  it('leaves out a watch whose process died', () => {
    const isAlive = vi.fn(() => false);
    expect(
      machineState({
        maxAgents: null,
        defaults: {},
        batches: [watch()],
        isAlive,
        usage: null,
        queues: [],
        batchQueues: [],
      }).watches,
    ).toEqual([]);
    expect(isAlive).toHaveBeenCalledWith(4242);
  });
});
