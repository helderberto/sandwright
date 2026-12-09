import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { Sleep } from './types.ts';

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

const watch = ({
  onCheck,
  checks,
}: {
  onCheck: () => Promise<readonly number[]>;
  checks: number;
}) => {
  const controller = new AbortController();
  const start = vi.fn(async () => 'done');
  const sleep = vi.fn<Sleep>(async () => {
    if (sleep.mock.calls.length >= checks) {
      controller.abort();
    }
  });
  const done = watchIssues({
    labels: DEFAULT_LABEL_NAMES,
    gh: vi.fn<Exec>(async () => READY),
    start,
    succeeded: () => true,
    limit: 1,
    pollMs: 1000,
    dailyBudgetMs: null,
    signal: controller.signal,
    warn: vi.fn(),
    sleep,
    onCheck,
  });
  return { start, done };
};

describe('watchIssues onCheck', () => {
  it('runs at each check, such as to continue blocked runs a person answered', async () => {
    const onCheck = vi.fn(async () => []);

    await watch({ onCheck, checks: 3 }).done;

    expect(onCheck).toHaveBeenCalledTimes(3);
  });

  it('starts no run for an issue it continued elsewhere', async () => {
    const { start, done } = watch({ onCheck: async () => [7], checks: 2 });

    await done;

    expect(start).not.toHaveBeenCalled();
  });
});
