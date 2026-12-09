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

describe('watchIssues, paused', () => {
  it('starts nothing new while paused, leaves the running one alone, and starts again once resumed', async () => {
    const controller = new AbortController();
    const gh: Mock<Exec> = vi.fn<Exec>(async () =>
      JSON.stringify(gh.mock.calls.length === 1 ? [raw(1)] : [raw(1), raw(2)]),
    );
    const stopped = vi.fn();
    const start = vi.fn(async ({ issue }: PickedIssue) => {
      if (issue.number === 2) {
        controller.abort(new Error('Stopped with Ctrl-C'));
        return 'done';
      }
      await new Promise((resolve) => controller.signal.addEventListener('abort', resolve));
      stopped(issue.number);
      return 'done';
    });
    // Paused at the second and third checks, resumed at the fourth.
    const paused = vi.fn(
      async () => paused.mock.calls.length === 2 || paused.mock.calls.length === 3,
    );
    const sleep = vi.fn(async () => {
      await new Promise((resolve) => setImmediate(resolve));
    });

    await watchIssues({
      labels: DEFAULT_LABEL_NAMES,
      gh,
      start,
      succeeded: () => true,
      limit: 2,
      pollMs: 1000,
      dailyBudgetMs: null,
      signal: controller.signal,
      warn: vi.fn(),
      sleep,
      paused,
    });

    expect(start.mock.calls.map(([pick]) => pick.issue.number)).toEqual([1, 2]);
    expect(gh).toHaveBeenCalledTimes(2);
    expect(paused).toHaveBeenCalledTimes(4);
    expect(stopped).toHaveBeenCalledWith(1);
  });
});
