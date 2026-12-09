import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Mock } from 'vitest';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { PickedIssue } from './types.ts';

type Start = (pick: PickedIssue) => Promise<string>;

const HOUR = 60 * 60 * 1000;
const POLL_MS = 5 * 60 * 1000;

const raw = (number: number, blockers: readonly string[] = []) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: blockers.map((state) => ({ state })) },
  parent: null,
});

// gh answers each poll in turn, then keeps giving its last answer.
type Answer = readonly ReturnType<typeof raw>[] | Error;

const ghAnswering = (answers: readonly Answer[]) => {
  const gh: Mock<Exec> = vi.fn<Exec>(async () => {
    const answer: Answer | undefined = answers[Math.min(gh.mock.calls.length, answers.length) - 1];
    if (answer instanceof Error) {
      throw answer;
    }
    return JSON.stringify(answer);
  });
  return gh;
};

// A clock that each wait moves on, stopping the watch after `waits` waits.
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

// Works until the watch stops, like a run in a sandbox.
const untilStopped = (signal: AbortSignal) =>
  new Promise<string>((resolve) => {
    signal.addEventListener('abort', () => resolve('stopped'), { once: true });
  });

const numbersStarted = (start: Mock<Start>) =>
  start.mock.calls.map(([{ issue, retry }]) => ({ number: issue.number, retry }));

const watch = (input: {
  gh: Exec;
  start: (pick: PickedIssue) => Promise<string>;
  controller: AbortController;
  waits: number;
  limit?: number;
  dailyBudgetMs?: number | null;
}) => {
  const sleep = sleeper({ controller: input.controller, waits: input.waits });
  const warn = vi.fn();
  const done = watchIssues({
    labels: DEFAULT_LABEL_NAMES,
    gh: input.gh,
    start: input.start,
    succeeded: (result) => result !== 'failed',
    limit: input.limit ?? 2,
    pollMs: POLL_MS,
    dailyBudgetMs: input.dailyBudgetMs ?? null,
    signal: input.controller.signal,
    warn,
    sleep,
  });
  return { done, sleep, warn };
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 6, 20, 0));
});

describe('watchIssues', () => {
  it('polls gh for ready issues, and survives a failed poll', async () => {
    const fake = ghAnswering([new Error('gh: network down'), [raw(1)]]);
    const start = vi.fn<Start>(async () => 'done');
    const controller = new AbortController();

    const { done, warn } = watch({ gh: fake, start, controller, waits: 3 });

    expect(await done).toEqual(['done']);
    expect(fake).toHaveBeenCalledWith([
      'issue',
      'list',
      '--state',
      'open',
      '--limit',
      '300',
      '--json',
      'number,title,body,url,labels,blockedBy,parent',
    ]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('gh: network down'));
    expect(numbersStarted(start)).toEqual([{ number: 1, retry: false }]);
  });

  it('waits the poll interval between checks', async () => {
    const controller = new AbortController();

    const { done, sleep } = watch({
      gh: ghAnswering([[]]),
      start: vi.fn<Start>(async () => 'done'),
      controller,
      waits: 2,
    });
    await done;

    expect(sleep.mock.calls.map(([{ ms }]) => ms)).toEqual([POLL_MS, POLL_MS]);
  });

  it('skips an issue whose run is still in flight', async () => {
    const controller = new AbortController();
    const start = vi.fn<Start>(() => untilStopped(controller.signal));

    const { done } = watch({ gh: ghAnswering([[raw(1)]]), start, controller, waits: 3 });

    expect(await done).toEqual(['stopped']);
    expect(numbersStarted(start)).toEqual([{ number: 1, retry: false }]);
  });

  it('starts no more runs at once than its limit', async () => {
    const controller = new AbortController();
    const start = vi.fn<Start>(() => untilStopped(controller.signal));

    const { done } = watch({
      gh: ghAnswering([[raw(1), raw(2), raw(3)]]),
      start,
      controller,
      waits: 3,
      limit: 2,
    });
    await done;

    expect(numbersStarted(start).map(({ number }) => number)).toEqual([1, 2]);
  });

  it('picks an issue its blocker unblocked at the next check', async () => {
    const controller = new AbortController();
    const start = vi.fn<Start>(async () => 'done');

    const { done } = watch({
      gh: ghAnswering([[raw(1), raw(2, ['OPEN'])], [raw(2, ['CLOSED'])]]),
      start,
      controller,
      waits: 3,
    });
    await done;

    expect(numbersStarted(start).map(({ number }) => number)).toEqual([1, 2]);
  });

  it('retries a failed issue once, then leaves it', async () => {
    const controller = new AbortController();
    const start = vi.fn<Start>(async () => 'failed');

    const { done } = watch({ gh: ghAnswering([[raw(1)]]), start, controller, waits: 5 });

    expect(await done).toEqual(['failed', 'failed']);
    expect(numbersStarted(start)).toEqual([
      { number: 1, retry: false },
      { number: 1, retry: true },
    ]);
  });

  it('counts a run that throws as failed', async () => {
    const controller = new AbortController();
    const start = vi.fn<Start>(async () => {
      throw new Error('sandbox broke');
    });

    const { done } = watch({ gh: ghAnswering([[raw(1)]]), start, controller, waits: 5 });

    expect(await done).toEqual([new Error('sandbox broke'), new Error('sandbox broke')]);
  });
});

describe('watchIssues budgets', () => {
  it('stops at its budget, waiting for the runs it stopped', async () => {
    const controller = new AbortController();
    const fake = ghAnswering([[raw(1)]]);
    const start = vi.fn<Start>(() => untilStopped(controller.signal));
    const sleep = vi.fn(async () => {
      controller.abort(new DOMException('Budget exceeded', 'TimeoutError'));
    });

    const results = await watchIssues({
      labels: DEFAULT_LABEL_NAMES,
      gh: fake,
      start,
      succeeded: () => true,
      limit: 2,
      pollMs: POLL_MS,
      dailyBudgetMs: null,
      signal: controller.signal,
      warn: vi.fn(),
      sleep,
    });

    expect(results).toEqual(['stopped']);
    expect(fake).toHaveBeenCalledTimes(1);
  });

  it('pauses until the next day once the daily budget is spent', async () => {
    const controller = new AbortController();
    const start = vi.fn<Start>(async ({ issue }: PickedIssue) => {
      const day = new Date().getDate();
      vi.setSystemTime(Date.now() + 2 * HOUR);
      return `#${issue.number} on the ${day}th`;
    });

    const { done, sleep } = watch({
      gh: ghAnswering([[raw(1), raw(2)]]),
      start,
      controller,
      waits: 3,
      limit: 1,
      dailyBudgetMs: HOUR,
    });

    expect(await done).toEqual(['#1 on the 6th', '#2 on the 7th']);
    expect(sleep.mock.calls.map(([{ ms }]) => ms)).toEqual(
      expect.arrayContaining([2 * HOUR, 22 * HOUR]),
    );
  });
});
