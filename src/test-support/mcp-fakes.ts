import type { RunRecord } from '#/shared';
import type { McpActions, McpDeps } from '#/mcp';

const unexpected = (name: string) => () => {
  throw new Error(`${name} was not expected in this test`);
};

// For tests: a finished run, changed only where a test cares.
export const fakeRun = (overrides: Partial<RunRecord> = {}): RunRecord => ({
  version: 1,
  id: 'sandwright-fix-login-s1',
  sessionId: null,
  worktree: '/home/me/app/.sandwright/worktrees/sandwright-fix-login-s1',
  updatedAt: '2026-12-05T10:00:00.000Z',
  batchId: 's1',
  name: 'fix-login',
  repo: '/home/me/code/app',
  branch: 'sandwright/fix-login-s1',
  brief: '/home/me/code/app/.sandwright/briefs/fix-login.md',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  sandbox: 'sandwright',
  maxIterations: 10,
  issue: null,
  status: 'done',
  queuedAt: '2026-12-05T01:00:00.000Z',
  startedAt: '2026-12-05T01:00:01.000Z',
  finishedAt: '2026-12-05T01:30:00.000Z',
  commits: 2,
  error: null,
  prUrl: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-s1.log',
  pid: 4242,
  issueUrl: null,
  base: null,
  batch: null,
  lineage: null,
  resume: null,
  origin: null,
  usage: null,
  resolvedAt: null,
  resolvedReason: null,
  resumesAt: null,
  currentPass: null,
  passes: [],
  phase: null,
  phaseSince: null,
  phaseDetail: null,
  timeline: [],
  lastActivityAt: null,
  activity: null,
  waitingFor: null,
  reviews: [],
  reviewAgent: null,
  reviewModel: null,
  proposal: null,
  needsYou: [],
  blockedHosts: [],
  mainCheck: null,
  failFirst: null,
  handoff: null,
  note: null,
  diff: null,
  revert: null,
  ...overrides,
});

// For tests: deps that fail loudly unless a test gives them. No secret values are known.
export const fakeMcpDeps = (overrides: Partial<McpDeps> = {}): McpDeps => ({
  readRuns: unexpected('readRuns'),
  readLinkStates: async () => ({ pulls: {}, closedIssues: [] }),
  readLog: unexpected('readLog'),
  isDirectory: unexpected('isDirectory'),
  git: unexpected('git'),
  doctor: unexpected('doctor'),
  readSecrets: () => [],
  ...overrides,
});

// For tests: actions that fail loudly unless a test gives them.
export const fakeMcpActions = (overrides: Partial<McpActions> = {}): McpActions => ({
  stopRun: unexpected('stopRun'),
  stopBatch: unexpected('stopBatch'),
  retryRun: unexpected('retryRun'),
  continueRun: unexpected('continueRun'),
  discardRun: unexpected('discardRun'),
  ...overrides,
});
