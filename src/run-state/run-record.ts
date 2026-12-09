import {
  redact,
  RUN_FILE_VERSION,
  RUN_PHASE,
  RUN_STATUS,
  worktreeOf,
  type Job,
  type Outcome,
  type RunBase,
  type RunBatch,
  type RunLineage,
  type RunOrigin,
  type RunRecord,
  type RunResume,
} from '#/shared';
import { REVIEW_NOT_PASSED } from './constants.ts';
import { endOpenPasses } from './pass-record.ts';
import { enteredPhase } from './phase-record.ts';

type RecordedJob = Pick<
  Job,
  | 'name'
  | 'repo'
  | 'branch'
  | 'branchPrefix'
  | 'brief'
  | 'agent'
  | 'model'
  | 'sandbox'
  | 'maxIterations'
  | 'issue'
  | 'logPath'
  | 'review'
  | 'reviewModel'
  | 'note'
>;

export const ACTIVE: readonly string[] = [RUN_STATUS.queued, RUN_STATUS.running, RUN_STATUS.paused];

export const runId = (branch: string) => branch.replaceAll('/', '-');

const errorText = (error: Error) =>
  error.name === 'TimeoutError' ? 'Budget exceeded' : redact(error.message);

export const queuedRecord = ({
  job,
  run,
}: {
  job: RecordedJob;
  run: {
    batchId: string;
    pid: number;
    now: string;
    base: RunBase | null;
    batch: RunBatch | null;
    lineage: RunLineage | null;
    resume: RunResume | null;
    origin: RunOrigin;
  };
}): RunRecord => ({
  version: RUN_FILE_VERSION,
  id: runId(job.branch),
  sessionId: null,
  worktree: worktreeOf(job),
  updatedAt: run.now,
  batchId: run.batchId,
  name: job.name,
  repo: job.repo,
  branch: job.branch,
  ...(job.branchPrefix === undefined ? {} : { branchPrefix: job.branchPrefix }),
  brief: job.issue === null ? job.brief : '',
  agent: job.agent,
  model: job.model,
  sandbox: job.sandbox,
  maxIterations: job.maxIterations,
  issue: job.issue === null ? null : { number: job.issue.number, title: job.issue.title },
  status: RUN_STATUS.queued,
  queuedAt: run.now,
  startedAt: null,
  finishedAt: null,
  commits: null,
  error: null,
  prUrl: null,
  logPath: job.logPath,
  pid: run.pid,
  issueUrl: job.issue?.url ?? null,
  base: run.base,
  batch: run.batch,
  lineage: run.lineage,
  resume: run.resume,
  origin: run.origin,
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
  reviewModel: job.review ? job.reviewModel : null,
  proposal: null,
  needsYou: [],
  failFirst: null,
  handoff: null,
  note: job.note ?? null,
  diff: null,
  revert: null,
});

export const startedRecord = ({ record, now }: { record: RunRecord; now: string }): RunRecord =>
  enteredPhase({
    record: { ...record, status: RUN_STATUS.running, startedAt: now, waitingFor: null },
    entry: { phase: RUN_PHASE.setup, detail: null },
    now,
  });

const outcomeError = (outcome: Outcome | Error) => {
  if (outcome instanceof Error) {
    return errorText(outcome);
  }
  if (outcome.blocked !== undefined) {
    return redact(outcome.blocked);
  }
  return outcome.reviewNotPassed === true ? REVIEW_NOT_PASSED : null;
};

const proposalOf = (outcome: Outcome | Error) =>
  outcome instanceof Error || outcome.proposal === undefined ? null : redact(outcome.proposal);

const finishedStatus = ({ outcome, aborted }: { outcome: Outcome | Error; aborted: boolean }) => {
  if (!(outcome instanceof Error) && outcome.completed) {
    return RUN_STATUS.done;
  }
  if (aborted) {
    return RUN_STATUS.stopped;
  }
  if (outcome instanceof Error) {
    return RUN_STATUS.failed;
  }
  return outcome.blocked === undefined ? RUN_STATUS.incomplete : RUN_STATUS.blocked;
};

export const finishedRecord = ({
  record,
  outcome,
  aborted,
  now,
}: {
  record: RunRecord;
  outcome: Outcome | Error;
  aborted: boolean;
  now: string;
}): RunRecord => ({
  ...record,
  status: finishedStatus({ outcome, aborted }),
  finishedAt: now,
  commits: outcome instanceof Error ? null : outcome.commits,
  error: outcomeError(outcome),
  usage: outcome instanceof Error ? record.usage : (outcome.usage ?? null),
  proposal: proposalOf(outcome),
  needsYou: outcome instanceof Error ? [] : (outcome.needsYou ?? []).map(redact),
  failFirst: outcome instanceof Error ? null : (outcome.failFirst ?? null),
  waitingFor: null,
  resumesAt: null,
  passes: endOpenPasses({ passes: record.passes, now }),
});

// A pull request left open, though merging was asked for, needs a person: the run needs attention.
export const publishedRecord = ({
  record,
  pr,
  merge,
}: {
  record: RunRecord;
  pr: string | Error | undefined;
  merge?: string | Error | undefined;
}): RunRecord => {
  if (pr === undefined) {
    return record;
  }
  if (pr instanceof Error) {
    return { ...record, error: `Not published: ${errorText(pr)}` };
  }
  return merge instanceof Error
    ? {
        ...record,
        prUrl: pr,
        status: RUN_STATUS.incomplete,
        error: `Not merged: ${errorText(merge)}`,
      }
    : { ...record, prUrl: pr };
};

// A record left queued or running by a process that no longer exists will never finish.
export const withLiveness = ({
  record,
  isAlive,
}: {
  record: RunRecord;
  isAlive: (pid: number) => boolean;
}): RunRecord =>
  ACTIVE.includes(record.status) && !isAlive(record.pid)
    ? { ...record, status: RUN_STATUS.interrupted }
    : record;
