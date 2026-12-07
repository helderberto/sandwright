import { basename, resolve } from 'node:path';
import { RUN_STATUS, statusLabel, type RunRecord } from '#/shared';
import { ATTENTION_STATUSES, NEEDS_ATTENTION } from './constants.ts';
import type { RunFilter } from './types.ts';

export type RunSummary = Pick<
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
>;

const needsAttention = (record: RunRecord) =>
  ATTENTION_STATUSES.includes(record.status) ||
  (record.status === RUN_STATUS.done && record.error !== null);

const matchesStatus = ({ record, status }: { record: RunRecord; status: RunFilter }) =>
  status === NEEDS_ATTENTION ? needsAttention(record) : record.status === status;

const matchesRepo = ({ record, repo }: { record: RunRecord; repo: string }) =>
  basename(record.repo) === repo || resolve(record.repo) === resolve(repo);

export const filterRuns = ({
  runs,
  status,
  repo,
}: {
  runs: readonly RunRecord[];
  status?: RunFilter;
  repo?: string;
}) =>
  runs.filter(
    (record) =>
      (status === undefined || matchesStatus({ record, status })) &&
      (repo === undefined || matchesRepo({ record, repo })),
  );

export const runSummary = (record: RunRecord): RunSummary => ({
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
});

const commitsText = (commits: number) => (commits === 1 ? '1 commit' : `${commits} commits`);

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
  ];
  return [
    facts.join(' · '),
    ...(run.error === null ? [] : [`  error: ${run.error}`]),
    ...(run.prUrl === null ? [] : [`  pr: ${run.prUrl}`]),
    ...(run.status === RUN_STATUS.running && run.activity !== null
      ? [`  now: ${run.activity}`]
      : []),
  ].join('\n');
};
