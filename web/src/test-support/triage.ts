import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';

import { makeRun } from '#/test-support';

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const ALL_ACTIONS = ['continue', 'retry', 'discard', 'resolve'] as const;

const needing = (id: string, queuedAt: string): RunRecord =>
  makeRun({
    id,
    name: `task-${id}`,
    status: 'incomplete',
    error: 'Budget exceeded',
    queuedAt,
    finishedAt: queuedAt,
    allowedActions: [...ALL_ACTIONS],
  });

// Three runs that need attention, newest first: a, b, c.
export const TRIAGE_RUNS: readonly RunRecord[] = [
  needing('a', '2026-01-10T12:00:00.000Z'),
  needing('b', '2026-01-10T11:00:00.000Z'),
  needing('c', '2026-01-10T10:00:00.000Z'),
];

// The write guard's token, as the server puts it in the page.
export const addToken = () => {
  const meta = document.createElement('meta');
  meta.name = 'sandwright-csrf';
  meta.content = TOKEN;
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
};

const ACTION = /\/api\/runs\/\w+\/(continue|retry|resolve|discard)$/;

const answer = (url: string): Promise<Response> => {
  if (url.includes('/log')) {
    return Promise.resolve(Response.json({ lines: ['step one', 'step two'] }));
  }
  if (ACTION.test(url)) {
    return Promise.resolve(Response.json({ ok: true, message: 'Done.' }));
  }
  return new Promise<Response>(() => undefined);
};

// Logs and actions answer; the rest never does.
export const setUpTriage = () => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal('fetch', vi.fn(answer));
  window.history.replaceState(null, '', '/?tab=attention');
  vi.mocked(useRuns).mockReturnValue({ runs: TRIAGE_RUNS, connection: 'live', receivedAt: null });
};

// The run ids the dashboard posted an action to, with the action.
export const posted = (): readonly string[] =>
  vi
    .mocked(fetch)
    .mock.calls.map(([url]) => String(url))
    .filter((url) => ACTION.test(url))
    .map((url) => url.replace('/api/runs/', ''));
