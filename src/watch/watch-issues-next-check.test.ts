import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { Sleep } from './types.ts';

const POLL_MS = 5 * 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 6, 20, 0));
});

describe('watchIssues next check', () => {
  it('reports when it checks next, before each wait', async () => {
    const controller = new AbortController();
    const onNextCheck = vi.fn();
    const begin = Date.now();
    const sleep = vi.fn<Sleep>(async ({ ms }) => {
      vi.setSystemTime(Date.now() + ms);
      if (sleep.mock.calls.length >= 2) {
        controller.abort();
      }
    });

    await watchIssues({
      labels: DEFAULT_LABEL_NAMES,
      gh: vi.fn<Exec>(async () => '[]'),
      start: async () => 'done',
      succeeded: () => true,
      limit: 1,
      pollMs: POLL_MS,
      dailyBudgetMs: null,
      signal: controller.signal,
      warn: vi.fn(),
      sleep,
      onNextCheck,
    });

    expect(onNextCheck.mock.calls).toEqual([
      [new Date(begin + POLL_MS).toISOString()],
      [new Date(begin + 2 * POLL_MS).toISOString()],
    ]);
  });
});
