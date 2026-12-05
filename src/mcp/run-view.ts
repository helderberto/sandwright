import { basename, resolve } from 'node:path';
import { redact, RUN_STATUS, type RunRecord } from '#/shared';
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

const redactNullable = (text: string | null) => (text === null ? null : redact(text));

// Records are masked as they're written; mask again, in case an older sandwright wrote one.
export const redactRecord = (record: RunRecord): RunRecord => ({
  ...record,
  name: redact(record.name),
  branch: redact(record.branch),
  brief: redact(record.brief),
  error: redactNullable(record.error),
  prUrl: redactNullable(record.prUrl),
  issue: record.issue === null ? null : { ...record.issue, title: redact(record.issue.title) },
});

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
});

const commitsText = (commits: number) => (commits === 1 ? '1 commit' : `${commits} commits`);

export const formatRun = (run: RunSummary) => {
  const issue = run.issue === null ? '' : ` (issue #${run.issue.number}: ${run.issue.title})`;
  const facts = [
    `- ${run.id} [${run.status}] ${run.name}${issue}`,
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
  ].join('\n');
};
