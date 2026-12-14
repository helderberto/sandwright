import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Mock } from 'vitest';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { PickedIssue } from './types.ts';

const raw = (number: number) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: null,
});

const untilStopped = (signal: AbortSignal) =>
  new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve()));

const setup = ({ ready, limit }: { ready: number[]; limit: number }) => {
  const controller = new AbortController();
  const gh: Mock<Exec> = vi.fn<Exec>(async () => JSON.stringify(ready.map(raw)));
  const started: string[] = [];
  const stop = () => controller.abort(new Error('Stopped'));
  const base = {
    labels: DEFAULT_LABEL_NAMES,
    gh,
    start: vi.fn(async ({ issue }: PickedIssue) => {
      started.push(`#${issue.number}`);
      return 'done';
    }),
    succeeded: () => true,
    limit,
    pollMs: 1000,
    dailyBudgetMs: null as number | null,
    signal: controller.signal,
    warn: vi.fn(),
    sleep: async () => {
      await new Promise((resolve) => setImmediate(resolve));
      stop();
    },
  };
  return { base, started, stop };
};

describe('watchIssues, lessons', () => {
  it('starts issues while a lesson pass is still going, without waiting for it', async () => {
    const { base, started } = setup({ ready: [1], limit: 2 });
    const lessons = vi.fn(() => untilStopped(base.signal));

    await watchIssues({ ...base, lessons });

    expect(started).toEqual(['#1']);
    expect(lessons).toHaveBeenCalledTimes(1);
  });

  it('keeps one lesson pass in flight, across checks', async () => {
    const { base, stop } = setup({ ready: [], limit: 2 });
    const lessons = vi.fn(() => untilStopped(base.signal));
    const sleep = vi.fn(async () => {
      await new Promise((resolve) => setImmediate(resolve));
      if (sleep.mock.calls.length === 3) {
        stop();
      }
    });

    await watchIssues({ ...base, sleep, lessons });

    expect(lessons).toHaveBeenCalledTimes(1);
  });

  it('never runs a lesson pass beyond the parallel limit', async () => {
    const { base } = setup({ ready: [1], limit: 1 });
    const lessons = vi.fn(async () => undefined);
    const start = vi.fn(async () => {
      await untilStopped(base.signal);
      return 'done';
    });

    await watchIssues({ ...base, start, lessons });

    expect(lessons).not.toHaveBeenCalled();
  });

  it('starts at most one lesson pass per poll, even when it ends at once', async () => {
    const { base, stop } = setup({ ready: [], limit: 2 });
    const lessons = vi.fn(async () => undefined);
    const sleep = vi.fn(async () => {
      await new Promise((resolve) => setImmediate(resolve));
      if (sleep.mock.calls.length === 3) {
        stop();
      }
    });

    await watchIssues({ ...base, sleep, lessons });

    expect(lessons).toHaveBeenCalledTimes(1);
  });

  it('counts a lesson pass toward the daily budget', async () => {
    const { base, stop } = setup({ ready: [], limit: 2 });
    vi.useFakeTimers({ toFake: ['Date'] });
    const lessons = vi.fn(async () => {
      vi.setSystemTime(Date.now() + 60_000);
      if (lessons.mock.calls.length === 3) {
        stop();
      }
    });

    await watchIssues({ ...base, pollMs: 0, lessons, dailyBudgetMs: 30_000 });

    expect(lessons).toHaveBeenCalledTimes(1);
  });

  it('adds no result for a lesson pass', async () => {
    const { base, stop } = setup({ ready: [], limit: 2 });
    const lessons = vi.fn(async () => stop());

    expect(await watchIssues({ ...base, lessons })).toEqual([]);
  });
});
