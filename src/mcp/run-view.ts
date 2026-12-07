import { basename, resolve } from 'node:path';
import {
  RUN_STATUS,
  statusLabel,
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
> {
  readonly earlierTries: number;
  readonly supersededBy: Supersession | null;
}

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
  prUrl: record.prUrl,
  phase: record.phase,
  activity: record.activity,
  earlierTries: triage.earlier.length,
  supersededBy: triage.supersededBy,
});

const commitsText = (commits: number) => (commits === 1 ? '1 commit' : `${commits} commits`);

const earlierText = (count: number) => (count === 1 ? '1 earlier try' : `${count} earlier tries`);

const supersededText = ({ runId, url }: Supersession) =>
  `  superseded by: ${[runId, url].filter((part) => part !== null).join(' ')}`;

export const formatRun = (run: RunSummary) => {
  const issue = run.issue === null ? '' : ` (issue #${run.issue.number}: ${run.issue.title})`;
  const facts = [
    `- ${run.id} [${statusLabel(run)}] ${run.name}${issue}`,
    `repo ${basename(run.repo)}`,
    `branch ${run.branch}`,
    run.model,
    `queued ${run.queuedAt}`,
    ...(run.finishedAt === null ? [] : [`finished ${run.finishedAt}`]),
    ...(run.commits === null ? [] : [commitsText(run.commits)]),
    ...(run.earlierTries === 0 ? [] : [earlierText(run.earlierTries)]),
  ];
  return [
    facts.join(' · '),
    ...(run.error === null ? [] : [`  error: ${run.error}`]),
    ...(run.prUrl === null ? [] : [`  pr: ${run.prUrl}`]),
    ...(run.status === RUN_STATUS.running && run.activity !== null
      ? [`  now: ${run.activity}`]
      : []),
    ...(run.supersededBy === null ? [] : [supersededText(run.supersededBy)]),
  ].join('\n');
};
