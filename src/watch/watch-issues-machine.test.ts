import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Mock } from 'vitest';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { PickedIssue, Sleep } from './types.ts';

const READY = JSON.stringify([
  {
    number: 7,
    title: 'Fix login',
    body: '',
    url: 'https://github.com/o/r/issues/7',
    labels: [{ name: 'agent-ready' }],
    blockedBy: { nodes: [] },
    parent: null,
  },
]);

const POLL_MS = 60_000;

const watch = ({
  results,
  machineReady,
  checks,
}: {
  results: readonly string[];
  machineReady: () => Promise<boolean>;
  checks: number;
}) => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const controller = new AbortController();
  const start: Mock<(pick: PickedIssue) => Promise<string>> = vi.fn(
    async () => results[start.mock.calls.length - 1] ?? 'done',
  );
  const sleep = vi.fn<Sleep>(async () => {
    vi.setSystemTime(Date.now() + POLL_MS);
    if (sleep.mock.calls.length >= checks) {
      controller.abort();
    }
  });
  const done = watchIssues({
    labels: DEFAULT_LABEL_NAMES,
    gh: vi.fn<Exec>(async () => READY),
    start,
    succeeded: (result) => result === 'done',
    machineStop: (result) => result === 'vm down',
    machineReady,
    limit: 1,
    pollMs: POLL_MS,
    dailyBudgetMs: null,
    signal: controller.signal,
    warn: vi.fn(),
    sleep,
  });
  return { start, done };
};

describe('watchIssues, machine stops', () => {
  it('retries a machine stop on its own once the machine passes its checks', async () => {
    const machineReady = vi.fn(async () => true);
    const { start, done } = watch({ results: ['vm down', 'done'], machineReady, checks: 4 });

    await done;

    expect(start.mock.calls.map(([pick]) => pick.retry)).toEqual([false, true]);
    expect(machineReady).toHaveBeenCalledTimes(1);
  });

  it('waits while the machine fails its checks', async () => {
    const answers = [false, false, true];
    const machineReady = vi.fn(async () => answers.shift() ?? true);
    const { start, done } = watch({ results: ['vm down', 'done'], machineReady, checks: 6 });

    await done;

    expect(machineReady).toHaveBeenCalledTimes(3);
    expect(start).toHaveBeenCalledTimes(2);
  });

  it('retries a machine stop however many agent attempts the issue used', async () => {
    const { start, done } = watch({
      results: ['vm down', 'vm down', 'failed', 'done'],
      machineReady: async () => true,
      checks: 12,
    });

    await done;

    expect(start).toHaveBeenCalledTimes(4);
  });
});
