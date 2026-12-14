import type { CauseStep } from './cause-types.ts';
import { RUN_STATUS } from './constants.ts';
import { explainError } from './explain-error.ts';
import { isHeld } from './held-run.ts';
import { isPlanWait, PLAN_WAIT_REASON } from './plan-wait.ts';
import { stopKind, type StopFacts } from './stop-kind.ts';
import type { LinkStates, NeedsYou, NeedsYouAction, PullState } from './task-types.ts';
import type { RunRecord, RunStatus } from './types.ts';

// The fields the rule reads, so the dashboard page's mirror of RunRecord fits too.
export type NeedsYouFacts = StopFacts & Pick<RunRecord, 'resolvedAt' | 'prUrl'>;

// What is known of a run's issue and pull request, when the host read it from GitHub.
export interface RunLinks {
  readonly issueClosed?: boolean;
  readonly pull?: PullState;
  // Its pull request is a draft with passing checks and no conflicts.
  readonly greenDraft?: boolean;
}

export const GREEN_DRAFT_REASON = 'Green draft: review it';

// Statuses of a run that ended short, for a person to look at until it's resolved.
export const ENDED_SHORT: readonly RunStatus[] = [
  RUN_STATUS.failed,
  RUN_STATUS.incomplete,
  RUN_STATUS.blocked,
  RUN_STATUS.stopped,
  RUN_STATUS.interrupted,
];

const ACTION_OF_STEP: Readonly<Record<CauseStep, NeedsYouAction>> = {
  continue: 'Continue',
  retry: 'Retry',
  resolve: 'Review',
};

const explained = (run: NeedsYouFacts): { reason: string; step: CauseStep } => {
  if (run.error === null) {
    return { reason: `Run ${run.status}`, step: run.status === 'failed' ? 'retry' : 'continue' };
  }
  const { title, step } = explainError({ error: run.error, prUrl: run.prUrl });
  return { reason: title, step };
};

// What to do with a run that stopped short. A policy stop never retries: only a person changes
// what it hit. A blocked run's error is its question, so answering it continues the run.
export const recommendedStep = (run: NeedsYouFacts): CauseStep => {
  if (stopKind(run) === 'policy') {
    return 'resolve';
  }
  return run.status === 'blocked' ? 'continue' : explained(run).step;
};

export const recommendation = (run: NeedsYouFacts): NeedsYou => ({
  reason: explained(run).reason,
  action: ACTION_OF_STEP[recommendedStep(run)],
});

const isSpent = ({ issueClosed = false, pull }: RunLinks) =>
  issueClosed || pull === 'merged' || pull === 'closed';

// The one entry a run has in Needs you, or null when it needs no person: it did not stop short,
// it is resolved, the machine retries it itself, or its issue or pull request has closed.
export const needsYou = ({
  run,
  links = {},
}: {
  run: NeedsYouFacts;
  links?: RunLinks;
}): NeedsYou | null => {
  const endedShort = ENDED_SHORT.includes(run.status) || isHeld(run);
  if (!endedShort || run.resolvedAt !== null || stopKind(run) === 'machine' || isSpent(links)) {
    return null;
  }
  if (isPlanWait(run)) {
    return { reason: PLAN_WAIT_REASON, action: 'Review' };
  }
  // Only a person lifts a policy stop: it keeps its own reason.
  if (links.greenDraft === true && stopKind(run) !== 'policy') {
    return { reason: GREEN_DRAFT_REASON, action: 'Review' };
  }
  return recommendation(run);
};

// A run's links, read from what the host knows of GitHub.
export const linksOf = ({
  run,
  states,
}: {
  run: Pick<RunRecord, 'prUrl' | 'issueUrl'>;
  states: LinkStates;
}): RunLinks => ({
  issueClosed: run.issueUrl !== null && states.closedIssues.includes(run.issueUrl),
  greenDraft: run.prUrl !== null && (states.greenDrafts ?? []).includes(run.prUrl),
  ...(run.prUrl === null || states.pulls[run.prUrl] === undefined
    ? {}
    : { pull: states.pulls[run.prUrl] }),
});
