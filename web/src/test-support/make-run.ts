import type { RunRecord } from '@/lib/types';

export const makeRun = (overrides: Partial<RunRecord> = {}): RunRecord => ({
  id: 'run-1',
  batchId: 'batch-1',
  name: 'dark-mode.md',
  repo: '/Users/me/code/my-app',
  branch: 'sandwright/dark-mode',
  brief: 'Add a dark mode.',
  model: 'claude-opus-4-1',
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
  logPath: '/Users/me/code/my-app/.sandcastle/logs/run-1.log',
  pid: 4242,
  ...overrides,
});
