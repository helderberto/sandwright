import type { RunRecord } from '#/shared';
import { liveBranches } from './live-branches.ts';

const record = (overrides: Partial<RunRecord>): RunRecord => ({
  version: 1,
  id: 'sandwright-a',
  sessionId: null,
  worktree: '/home/me/app/.sandcastle/worktrees/x',
  updatedAt: '2026-12-05T10:00:00.000Z',
  batchId: '20261205-1010',
  name: 'a',
  repo: '/home/me/app',
  branch: 'sandwright/a',
  brief: '',
  agent: 'claude-code',
  model: 'm',
  sandbox: 'sandwright',
  maxIterations: 10,
  issue: null,
  status: 'running',
  queuedAt: '2026-12-05T10:10:00.000Z',
  startedAt: null,
  finishedAt: null,
  commits: null,
  error: null,
  prUrl: null,
  logPath: '/home/me/.local/state/sandwright/logs/a.log',
  pid: 42,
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
  switches: [],
  ...overrides,
});

describe('liveBranches', () => {
  it("lists the branches of this repo's queued and running runs", () => {
    const records = [
      record({ branch: 'sandwright/a', status: 'running' }),
      record({ branch: 'sandwright/b', status: 'queued' }),
      record({ branch: 'sandwright/c', status: 'done' }),
      record({ branch: 'sandwright/d', status: 'interrupted' }),
      record({ branch: 'sandwright/e', repo: '/home/me/api' }),
      record({ branch: 'sandwright/f', status: 'paused' }),
    ];

    expect(liveBranches({ records, repo: '/home/me/app' })).toEqual([
      'sandwright/a',
      'sandwright/b',
      'sandwright/f',
    ]);
  });

  it('matches the repo however its path is written', () => {
    expect(
      liveBranches({ records: [record({ repo: '/home/me/app/' })], repo: '/home/me/./app' }),
    ).toEqual(['sandwright/a']);
  });
});
