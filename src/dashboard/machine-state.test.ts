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

describe('machineState', () => {
  it('gives the agent cap and each live watch with its next check', () => {
    expect(machineState({ maxAgents: 4, batches: [watch()], isAlive: alive })).toEqual({
      maxAgents: 4,
      watches: [{ batchId: '20261207-0900', nextCheckAt: '2026-12-07T09:05:00.000Z' }],
    });
  });

  it.each([
    ['a batch that is not a watch', watch({ options: { ...watch().options, watch: false } })],
    ['an ended watch', watch({ endedAt: '2026-12-07T10:00:00.000Z' })],
    ['a stopped watch', watch({ stopped: true })],
  ])('leaves out %s', (_, batch) => {
    expect(machineState({ maxAgents: null, batches: [batch], isAlive: alive }).watches).toEqual([]);
  });

  it('leaves out a watch whose process died', () => {
    const isAlive = vi.fn(() => false);
    expect(machineState({ maxAgents: null, batches: [watch()], isAlive }).watches).toEqual([]);
    expect(isAlive).toHaveBeenCalledWith(4242);
  });
});
