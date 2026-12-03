import { basename } from 'node:path';
import type { Job, Outcome } from '#/shared';

export interface RunReport {
  readonly job: Pick<Job, 'brief' | 'branch' | 'issue'>;
  readonly outcome: Outcome | Error;
  readonly pr?: string | Error;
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
  return `${outcome.commits} ${outcome.commits === 1 ? 'commit' : 'commits'}`;
};

const label = (job: RunReport['job']) =>
  job.issue === null ? basename(job.brief) : `#${job.issue.number}`;

const published = (pr: RunReport['pr']) => {
  if (pr === undefined) {
    return [];
  }
  return [pr instanceof Error ? `not published: ${pr.message}` : pr];
};

export const formatSummary = (reports: readonly RunReport[]) =>
  reports.map(({ job, outcome, pr }) =>
    [status(outcome).padEnd(10), label(job), job.branch, detail(outcome), ...published(pr)].join(
      '  ',
    ),
  );
