import { basename } from 'node:path';
import type { Job, Outcome } from '#/shared';

export interface RunReport {
  readonly job: Pick<Job, 'brief' | 'branch' | 'issue'>;
  readonly outcome: Outcome | Error;
  readonly pr?: string | Error;
  // What merging it did, such as "merged", or why it didn't merge.
  readonly merge?: string | Error;
}

const status = (outcome: Outcome | Error) => {
  if (outcome instanceof Error) {
    return 'failed';
  }
  return outcome.completed ? 'done' : 'incomplete';
};

const detail = (outcome: Outcome | Error) => {
  if (outcome instanceof Error && outcome.name === 'TimeoutError') {
    return 'budget exceeded';
  }
  if (outcome instanceof Error) {
    return outcome.message;
  }
  const commits = `${outcome.commits} ${outcome.commits === 1 ? 'commit' : 'commits'}`;
  return outcome.failedCheck === undefined
    ? commits
    : `${commits}, check still failing: ${outcome.failedCheck}`;
};

const label = (job: RunReport['job']) =>
  job.issue === null ? basename(job.brief) : `#${job.issue.number}`;

const published = (pr: RunReport['pr']) => {
  if (pr === undefined) {
    return [];
  }
  return [pr instanceof Error ? `not published: ${pr.message}` : pr];
};

const merged = (merge: RunReport['merge']) => {
  if (merge === undefined) {
    return [];
  }
  return [merge instanceof Error ? `not merged: ${merge.message}` : merge];
};

export const formatSummary = (reports: readonly RunReport[]) =>
  reports.map(({ job, outcome, pr, merge }) =>
    [
      status(outcome).padEnd(10),
      label(job),
      job.branch,
      detail(outcome),
      ...published(pr),
      ...merged(merge),
    ].join('  '),
  );
