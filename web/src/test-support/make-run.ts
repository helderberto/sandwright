import type { RunRecord } from '@/lib/types';

export const makeRun = (overrides: Partial<RunRecord> = {}): RunRecord => ({
  id: 'run-1',
  batchId: 'batch-1',
  name: 'dark-mode.md',
  repo: '/Users/me/code/my-app',
  branch: 'sandwright/dark-mode-20260110-1000',
  brief: '/Users/me/code/my-app/.sandwright/briefs/dark-mode.md',
  model: 'claude-opus-5-5',
  sandbox: 'seatbelt',
  maxIterations: 10,
  issue: null,
  status: 'done',
  queuedAt: '2026-01-10T10:00:00.000Z',
  startedAt: '2026-01-10T10:00:05.000Z',
  finishedAt: '2026-01-10T10:12:05.000Z',
  commits: 3,
  error: null,
  prUrl: null,
  logPath: '/Users/me/.local/state/sandwright/logs/dark-mode-20260110-1000.log',
  pid: 4242,
  ...overrides,
});
