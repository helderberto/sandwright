import type { RunRecord } from '#/shared';

// A finished brief run, for tests to change only what they're about.
export const runRecord = (overrides: Partial<RunRecord> = {}): RunRecord => ({
  id: 'sandwright-fix-login-20261205-0930',
  batchId: '20261205-0930',
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-20261205-0930',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  model: 'claude-opus-5-5',
  sandbox: 'bwrap',
  maxIterations: 10,
  issue: null,
  status: 'incomplete',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: '2026-12-05T09:30:01.000Z',
  finishedAt: '2026-12-05T10:00:00.000Z',
  commits: 2,
  error: null,
  prUrl: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261205-0930.log',
  pid: 4242,
  ...overrides,
});
