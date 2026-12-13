import { basename, resolve } from 'node:path';
import {
  explainError,
  formatCost,
  runCost,
  RUN_STATUS,
  shortRunId,
  statusLabel,
  type ErrorCause,
  type NeedsYou,
  type RunRecord,
  type RunTriage,
  type Supersession,
} from '#/shared';
import { NEEDS_ATTENTION } from './constants.ts';
import type { RunFilter } from './types.ts';

export interface RunSummary extends Pick<
  RunRecord,
  | 'id'
  | 'batchId'
  | 'name'
  | 'issue'
  | 'repo'
  | 'branch'
  | 'status'
  | 'model'
  | 'queuedAt'
  | 'startedAt'
  | 'finishedAt'
  | 'commits'
  | 'error'
  | 'prUrl'
  | 'phase'
  | 'activity'
  | 'origin'
> {
  readonly shortId: string;
  readonly earlierTries: number;
  readonly supersededBy: Supersession | null;
  readonly needsYou: NeedsYou | null;
  readonly cause: ErrorCause | null;
  // In US dollars at list price, summed over its passes. Null when none reported a cost.
  readonly estimatedCostUsd: number | null;
}

// The error as a cause and one action, with what the record knows of its budget and pull request.
export const causeOf = (record: RunRecord): ErrorCause | null =>
  record.error === null
    ? null
    : explainError({ error: record.error, budget: record.batch?.budget, prUrl: record.prUrl });

type Triage = ReadonlyMap<string, RunTriage>;

const matchesStatus = ({
  record,
  status,
  triage,
}: {
  record: RunRecord;
  status: RunFilter;
  triage: Triage;
}) =>
  status === NEEDS_ATTENTION ? triage.get(record.id)?.attention === true : record.status === status;

const matchesRepo = ({ record, repo }: { record: RunRecord; repo: string }) =>
  basename(record.repo) === repo || resolve(record.repo) === resolve(repo);

// triage comes from triageRuns over every run, so needs_attention agrees with the dashboard.
export const filterRuns = ({
  runs,
  triage,
  status,
  repo,
}: {
  runs: readonly RunRecord[];
  triage: Triage;
  status?: RunFilter;
  repo?: string;
}) =>
  runs.filter(
    (record) =>
      (status === undefined || matchesStatus({ record, status, triage })) &&
      (repo === undefined || matchesRepo({ record, repo })),
  );

export const runSummary = (record: RunRecord, triage: RunTriage): RunSummary => ({
  id: record.id,
  shortId: shortRunId(record.id),
  batchId: record.batchId,
  name: record.name,
  issue: record.issue,
  repo: record.repo,
  branch: record.branch,
  status: record.status,
  model: record.model,
  queuedAt: record.queuedAt,
  startedAt: record.startedAt,
  finishedAt: record.finishedAt,
  commits: record.commits,
  error: record.error,
  cause: causeOf(record),
  prUrl: record.prUrl,
  phase: record.phase,
  activity: record.activity,
  origin: record.origin,
  earlierTries: triage.earlier.length,
  supersededBy: triage.supersededBy,
  needsYou: triage.needsYou,
  estimatedCostUsd: runCost(record),
});

const commitsText = (commits: number) => (commits === 1 ? '1 commit' : `${commits} commits`);

const earlierText = (count: number) => (count === 1 ? '1 earlier try' : `${count} earlier tries`);

const supersededText = ({ runId, url }: Supersession) =>
  `  superseded by: ${[runId, url].filter((part) => part !== null).join(' ')}`;

export const formatRun = (run: RunSummary) => {
  const issue = run.issue === null ? '' : ` (issue #${run.issue.number}: ${run.issue.title})`;
  const facts = [
    `- ${run.shortId} ${run.id} [${statusLabel(run)}] ${run.name}${issue}`,
    `repo ${basename(run.repo)}`,
    `branch ${run.branch}`,
    run.model,
    ...(run.origin === null ? [] : [`origin ${run.origin}`]),
    `queued ${run.queuedAt}`,
    ...(run.finishedAt === null ? [] : [`finished ${run.finishedAt}`]),
    ...(run.commits === null ? [] : [commitsText(run.commits)]),
    ...(run.earlierTries === 0 ? [] : [earlierText(run.earlierTries)]),
    ...(run.estimatedCostUsd === null
      ? []
      : [`est. ${formatCost(run.estimatedCostUsd)} at list price`]),
  ];
  return [
    facts.join(' · '),
    ...(run.needsYou === null
      ? []
      : [`  needs you: ${run.needsYou.action}, ${run.needsYou.reason}`]),
    ...(run.cause === null ? [] : [`  cause: ${run.cause.title}. ${run.cause.action}`]),
    ...(run.error === null ? [] : [`  error: ${run.error}`]),
    ...(run.prUrl === null ? [] : [`  pr: ${run.prUrl}`]),
    ...(run.status === RUN_STATUS.running && run.activity !== null
      ? [`  now: ${run.activity}`]
      : []),
    ...(run.supersededBy === null ? [] : [supersededText(run.supersededBy)]),
  ].join('\n');
};
