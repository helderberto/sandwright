import { triageRuns } from '#/shared';

import type { RunRecord } from '#/run-view';

const baseRun = (overrides: Partial<RunRecord>): Omit<RunRecord, 'triage'> => ({
  id: 'run-1',
  batchId: 'batch-1',
  name: 'dark-mode.md',
  repo: '/Users/me/code/my-app',
  worktree: '/Users/me/code/my-app/.sandwright/worktrees/sandwright-dark-mode-20260110-1000',
  branch: 'sandwright/dark-mode-20260110-1000',
  brief: '/Users/me/code/my-app/.sandwright/briefs/dark-mode.md',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  sandbox: 'sandwright',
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
  failFirst: null,
  handoff: null,
  note: null,
  diff: null,
  allowedActions: ['retry', 'discard'],
  ...overrides,
});

const ALONE = { attention: false, needsYou: null, earlier: [], supersededBy: null };

// Triaged as the server does, with the shared rule.
export const triaged = (runs: readonly RunRecord[]): readonly RunRecord[] => {
  const triage = triageRuns({ runs });
  return runs.map((run) => ({ ...run, triage: triage.get(run.id) ?? run.triage }));
};

export const runById = ({
  runs,
  id,
}: {
  readonly runs: readonly RunRecord[];
  readonly id: string;
}): RunRecord => {
  const found = runs.find((run) => run.id === id);
  if (found === undefined) {
    throw new Error(`No run ${id}`);
  }
  return found;
};

// A run alone in its task, unless the test gives its triage.
export const makeRun = (overrides: Partial<RunRecord> = {}): RunRecord => {
  const run = baseRun(overrides);
  return {
    ...run,
    triage: overrides.triage ?? triageRuns({ runs: [run] }).get(run.id) ?? ALONE,
  };
};
