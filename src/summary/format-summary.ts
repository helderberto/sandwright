import { basename } from 'node:path';
import {
  explainError,
  type EvidenceLink,
  failFirstLine,
  NotStartedError,
  type Job,
  type MainCheck,
  type Outcome,
  type RunBudget,
} from '#/shared';

export interface RunReport {
  // A report rebuilt from a run record may not know the agent.
  readonly job: Pick<Job, 'brief' | 'branch' | 'issue'> & Partial<Pick<Job, 'agent'>>;
  readonly outcome: Outcome | Error;
  readonly pr?: string | Error;
  // What merging it did, such as "merged", or why it didn't merge.
  readonly merge?: string | Error;
  // What checking main after the merge found.
  readonly mainCheck?: MainCheck;
  // The follow-up issue for criteria only a person can check, or why it wasn't opened.
  readonly followUp?: string | Error;
  // The screenshots on its pull request.
  readonly evidence?: readonly EvidenceLink[];
}

const status = (outcome: Outcome | Error) => {
  if (outcome instanceof NotStartedError) {
    return 'not started';
  }
  if (outcome instanceof Error) {
    return 'failed';
  }
  if (outcome.completed) {
    return 'done';
  }
  return outcome.blocked === undefined ? 'incomplete' : 'blocked';
};

interface Known {
  readonly budget: RunBudget | null;
  readonly prUrl: string | null;
}

// A known error as its cause and action. An unknown one stays as it was raised.
const explained = ({ error, known }: { error: Error; known: Known }) => {
  const message = error.name === 'TimeoutError' ? 'Budget exceeded' : error.message;
  const cause = explainError({ error: message, ...known });
  return cause.explanation === null ? message : `${cause.title}. ${cause.action}`;
};

const detail = ({ outcome, known }: { outcome: Outcome | Error; known: Known }) => {
  if (outcome instanceof NotStartedError) {
    return 'The budget ran out before it started. The next batch runs it';
  }
  if (outcome instanceof Error) {
    return explained({ error: outcome, known });
  }
  const commits = `${outcome.commits} ${outcome.commits === 1 ? 'commit' : 'commits'}`;
  if (outcome.blocked !== undefined) {
    return `${commits}, blocked: ${outcome.blocked}`;
  }
  if (outcome.reviewNotPassed === true) {
    return `${commits}, review not passed`;
  }
  if (outcome.failedCheck !== undefined) {
    return `${commits}, check still failing: ${outcome.failedCheck}`;
  }
  if (outcome.failFirst === undefined) {
    return commits;
  }
  const line = failFirstLine(outcome.failFirst);
  return `${commits}, ${line.charAt(0).toLowerCase()}${line.slice(1)}`;
};

const label = (job: RunReport['job']) => {
  const name = job.issue === null ? basename(job.brief) : `#${job.issue.number}`;
  return job.agent === undefined ? name : `${name} (${job.agent})`;
};

const published = ({ pr, known }: { pr: RunReport['pr']; known: Known }) => {
  if (pr === undefined) {
    return [];
  }
  return [pr instanceof Error ? `not published: ${explained({ error: pr, known })}` : pr];
};

const merged = ({ merge, known }: { merge: RunReport['merge']; known: Known }) => {
  if (merge === undefined) {
    return [];
  }
  return [merge instanceof Error ? `not merged: ${explained({ error: merge, known })}` : merge];
};

const failedMain = ({ failed, revert, held }: MainCheck) => {
  const what = `failed \`${failed?.command ?? 'a check'}\``;
  if (revert instanceof Error) {
    return `${what}, not reverted: ${revert.message}`;
  }
  if (revert !== undefined) {
    return `${what}, reverted by ${revert}`;
  }
  return held === 'person'
    ? `${what}, a person's merge: not reverted`
    : `${what}, main was red before: not reverted`;
};

const mainChecked = (mainCheck: MainCheck | undefined) => {
  if (mainCheck === undefined) {
    return [];
  }
  return [`main checked after merge: ${mainCheck.passed ? 'passed' : failedMain(mainCheck)}`];
};

const notStarted = ({ outcome }: RunReport) => Number(outcome instanceof NotStartedError);

// budget: the batch's, so a run it stopped says how long it was and where it was set.
// Runs it never started come last, apart from the runs it stopped.
export const formatSummary = (reports: readonly RunReport[], budget: RunBudget | null = null) =>
  reports
    .toSorted((a, b) => notStarted(a) - notStarted(b))
    .map(({ job, outcome, pr, merge, mainCheck }) => {
      const known = { budget, prUrl: typeof pr === 'string' ? pr : null };
      return [
        status(outcome).padEnd(10),
        label(job),
        job.branch,
        detail({ outcome, known }),
        ...published({ pr, known }),
        ...merged({ merge, known }),
        ...mainChecked(mainCheck),
      ].join('  ');
    });
