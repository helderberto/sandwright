import { join } from 'node:path';
import { worktreeOf, type RunRecord } from '#/shared';
import { ALWAYS_ALIVE_PID, CLOCK } from './constants.ts';

const MINUTE = 60_000;

export const at = (minutesAgo: number) =>
  new Date(Date.parse(CLOCK) - minutesAgo * MINUTE).toISOString();

export interface Sample {
  readonly repo: string;
  readonly batchId: string;
  readonly batchSize: number;
  readonly merge: boolean;
  readonly issue: number;
  readonly slug: string;
  readonly title: string;
  readonly position: number;
  readonly run: Partial<RunRecord>;
}

// A sample run, filled in as sandwright writes a record, with its log in logsDir.
export const recordOf = ({ logsDir, sample }: { logsDir: string; sample: Sample }): RunRecord => {
  const id = `sandwright-${sample.issue}-${sample.slug}-${sample.batchId}`;
  const issueUrl = `https://github.com/acme/${sample.repo.split('/').at(-1)}/issues/${sample.issue}`;
  const branch = `sandwright/${sample.issue}-${sample.slug}-${sample.batchId}`;
  return {
    version: 1,
    id,
    sessionId: null,
    worktree: worktreeOf({ repo: sample.repo, branch }),
    updatedAt: '2026-12-05T10:00:00.000Z',
    batchId: sample.batchId,
    name: `${sample.issue}-${sample.slug}`,
    repo: sample.repo,
    branch,
    brief: '',
    agent: 'claude-code',
    model: 'claude-opus-5-5',
    sandbox: 'sandwright',
    maxIterations: 10,
    issue: { number: sample.issue, title: sample.title },
    status: 'done',
    queuedAt: at(60),
    startedAt: null,
    finishedAt: null,
    commits: null,
    error: null,
    prUrl: null,
    logPath: join(logsDir, `${id}.log`),
    pid: ALWAYS_ALIVE_PID,
    issueUrl,
    base: { branch: 'main', sha: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0' },
    batch: {
      position: sample.position,
      size: sample.batchSize,
      merge: sample.merge,
      budgetEndsAt: null,
      budget: null,
    },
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
    ...sample.run,
  };
};
