import { newBatch, type BatchFile } from '#/batches';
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

const usage = {
  recordedAt: '2026-12-07T08:48:00.000Z',
  fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T12:00:00.000Z' },
  sevenDay: null,
};

describe('machineState', () => {
  it('gives the agent cap, the run defaults, each live watch with its next check and the plan usage', () => {
    const defaults = { parallel: 3, model: 'claude-opus-5-5' };
    expect(
      machineState({ maxAgents: 4, defaults, batches: [watch()], isAlive: alive, usage }),
    ).toEqual({
      maxAgents: 4,
      defaults,
      watches: [{ batchId: '20261207-0900', nextCheckAt: '2026-12-07T09:05:00.000Z' }],
      usage,
    });
  });

  it.each([
    ['a batch that is not a watch', watch({ options: { ...watch().options, watch: false } })],
    ['an ended watch', watch({ endedAt: '2026-12-07T10:00:00.000Z' })],
    ['a stopped watch', watch({ stopped: true })],
  ])('leaves out %s', (_, batch) => {
    expect(
      machineState({ maxAgents: null, defaults: {}, batches: [batch], isAlive: alive, usage: null })
        .watches,
    ).toEqual([]);
  });

  it('leaves out a watch whose process died', () => {
    const isAlive = vi.fn(() => false);
    expect(
      machineState({ maxAgents: null, defaults: {}, batches: [watch()], isAlive, usage: null })
        .watches,
    ).toEqual([]);
    expect(isAlive).toHaveBeenCalledWith(4242);
  });
});
