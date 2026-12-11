import { DEFAULT_LABEL_NAMES } from '#/labels';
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

describe('watchIssues, with runs live elsewhere', () => {
  it('leaves an issue that another process already runs, and starts the rest', async () => {
    const controller = new AbortController();
    const gh = vi.fn<Exec>(async () => JSON.stringify([raw(1), raw(2)]));
    const start = vi.fn<(pick: PickedIssue) => Promise<string>>(async () => {
      controller.abort(new Error('Stopped with Ctrl-C'));
      return 'done';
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
      sleep: async () => {},
      liveElsewhere: async () => [1],
    });

    expect(start.mock.calls.map(([pick]) => pick.issue.number)).toEqual([2]);
  });
});
