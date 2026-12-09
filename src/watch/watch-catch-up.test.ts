import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Mock } from 'vitest';
import type { StalePull } from '#/catch-up';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { PickedIssue, PickedPull } from './types.ts';

const POLL_MS = 5 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

const stale = (pull: number): StalePull => ({
  pull,
  base: 'main',
  reason: 'conflicts in src/a.ts',
  issues: [pull - 10],
});

const rawIssue = (number: number) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: null,
});

// Each answer in turn, then the last one again.
const answering = <T>(answers: readonly T[]) => {
  const fn: Mock<() => Promise<T>> = vi.fn(async () => {
    const answer = answers[Math.min(fn.mock.calls.length, answers.length) - 1];
    if (answer === undefined) {
      throw new Error('no answer');
    }
    return answer;
  });
  return fn;
};

const sleeper = ({ controller, waits }: { controller: AbortController; waits: number }) => {
  const sleep = vi.fn(async ({ ms, signal }: { ms: number; signal: AbortSignal }) => {
    await new Promise((resolve) => setImmediate(resolve));
    if (signal.aborted) {
      return;
    }
    vi.setSystemTime(Date.now() + ms);
    if (sleep.mock.calls.length >= waits) {
      controller.abort(new Error('Stopped with Ctrl-C'));
    }
  });
  return sleep;
};

const untilStopped = (signal: AbortSignal) =>
  new Promise<string>((resolve) => {
    signal.addEventListener('abort', () => resolve('stopped'), { once: true });
  });

const watch = (input: {
  heads: readonly string[];
  stales: readonly (readonly StalePull[])[];
  startPull: (pick: PickedPull) => Promise<string>;
  waits: number;
  issues?: readonly ReturnType<typeof rawIssue>[];
  startIssue?: (pick: PickedIssue) => Promise<string>;
  limit?: number;
  dailyBudgetMs?: number | null;
  controller?: AbortController;
}) => {
  const controller = input.controller ?? new AbortController();
  const head = answering(input.heads);
  const findStale = answering(input.stales);
  const start = vi.fn(input.startPull);
  const done = watchIssues({
    labels: DEFAULT_LABEL_NAMES,
    gh: vi.fn<Exec>(async () => JSON.stringify(input.issues ?? [])),
    start: input.startIssue ?? (async () => 'issue'),
    succeeded: (result) => result !== 'failed',
    limit: input.limit ?? 2,
    pollMs: POLL_MS,
    dailyBudgetMs: input.dailyBudgetMs ?? null,
    signal: controller.signal,
    warn: vi.fn(),
    sleep: sleeper({ controller, waits: input.waits }),
    catchUp: { head, stale: findStale, start },
  });
  return { done, head, findStale, start };
};

const pullsStarted = (start: Mock<(pick: PickedPull) => Promise<string>>) =>
  start.mock.calls.map(([{ stale: found, retry }]) => ({ pull: found.pull, retry }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 7, 10, 0));
});

describe('watchIssues catch-up', () => {
  it('starts one catch-up for a pull request that conflicts once the default branch moved', async () => {
    const { done, findStale, start } = watch({
      heads: ['h1', 'h2'],
      stales: [[], [stale(21)], []],
      startPull: async () => 'caught up',
      waits: 3,
    });

    expect(await done).toEqual(['caught up']);
    expect(pullsStarted(start)).toEqual([{ pull: 21, retry: false }]);
    expect(findStale).toHaveBeenCalledTimes(2);
  });

  it('checks no pull request while the default branch stays put', async () => {
    const { done, findStale, start } = watch({
      heads: ['h1'],
      stales: [[], [stale(21)]],
      startPull: async () => 'caught up',
      waits: 3,
    });

    await done;
    expect(findStale).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  it('starts none when every pull request still merges cleanly and passes', async () => {
    const { done, start } = watch({
      heads: ['h1', 'h2', 'h3'],
      stales: [[]],
      startPull: async () => 'caught up',
      waits: 3,
    });

    await done;
    expect(start).not.toHaveBeenCalled();
  });

  it('tries a pull request twice for a move, then leaves it', async () => {
    const { done, start } = watch({
      heads: ['h1'],
      stales: [[stale(21)]],
      startPull: async () => 'failed',
      waits: 5,
    });

    expect(await done).toEqual(['failed', 'failed']);
    expect(pullsStarted(start)).toEqual([
      { pull: 21, retry: false },
      { pull: 21, retry: true },
    ]);
  });

  it('tries it again when the default branch moves again', async () => {
    const { done, start } = watch({
      heads: ['h1', 'h1', 'h1', 'h2'],
      stales: [[stale(21)]],
      startPull: async () => 'failed',
      waits: 6,
    });

    await done;
    expect(pullsStarted(start)).toEqual([
      { pull: 21, retry: false },
      { pull: 21, retry: true },
      { pull: 21, retry: false },
      { pull: 21, retry: true },
    ]);
  });
});

describe('watchIssues catch-up limits', () => {
  it('shares --parallel with issue runs', async () => {
    const controller = new AbortController();
    const startIssue = vi.fn(() => untilStopped(controller.signal));
    const { done, start } = watch({
      heads: ['h1'],
      stales: [[stale(21), stale(22)]],
      startPull: () => untilStopped(controller.signal),
      issues: [rawIssue(1)],
      startIssue,
      limit: 2,
      waits: 3,
      controller,
    });

    await done;
    expect(pullsStarted(start)).toEqual([
      { pull: 21, retry: false },
      { pull: 22, retry: false },
    ]);
    expect(startIssue).not.toHaveBeenCalled();
  });

  it('starts no catch-up once the daily budget is spent', async () => {
    const { done, start } = watch({
      heads: ['h1', 'h2'],
      stales: [[], [stale(21)]],
      startPull: async () => 'caught up',
      issues: [rawIssue(1)],
      startIssue: async () => {
        vi.setSystemTime(Date.now() + 2 * HOUR);
        return 'issue';
      },
      limit: 1,
      dailyBudgetMs: HOUR,
      waits: 2,
    });

    expect(await done).toEqual(['issue']);
    expect(start).not.toHaveBeenCalled();
  });

  it('starts no catch-up once the budget stopped the batch', async () => {
    const controller = new AbortController();
    controller.abort(new DOMException('Budget exceeded', 'TimeoutError'));
    const { done, head, start } = watch({
      heads: ['h1'],
      stales: [[stale(21)]],
      startPull: async () => 'caught up',
      waits: 1,
      controller,
    });

    expect(await done).toEqual([]);
    expect(head).not.toHaveBeenCalled();
    expect(start).not.toHaveBeenCalled();
  });
});
