import { SETUP_ERROR_PATTERN, WAITING_FOR_HUMAN } from './constants.ts';
import { PLAN_WAIT, PLAN_WAIT_REASON } from './plan-wait.ts';
import type { BudgetSource, ErrorCause, RunBudget } from './cause-types.ts';

interface ErrorContext {
  readonly error: string;
  readonly budget?: RunBudget | null;
  readonly prUrl?: string | null;
}

interface Cause {
  readonly pattern: RegExp;
  readonly explain: (match: RegExpMatchArray, context: ErrorContext) => ErrorCause;
}

const SOURCES: Readonly<Record<BudgetSource, string>> = {
  flag: '--budget',
  project: 'the project config',
  machine: 'the machine config',
};

const MINUTE = 60_000;

const duration = (ms: number) => {
  const minutes = Math.round(ms / MINUTE);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest}m`;
  }
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
};

const budgetText = (budget: RunBudget | null | undefined) =>
  budget === null || budget === undefined
    ? ''
    : ` (${duration(budget.ms)}, from ${SOURCES[budget.source]})`;

const pullNumber = (prUrl: string | null | undefined) =>
  /\/pull\/(\d+)/.exec(prUrl ?? '')?.[1] ?? '<number>';

const CAUSES: readonly Cause[] = [
  {
    pattern: new RegExp(`${WAITING_FOR_HUMAN}(.+)$`),
    explain: (match) => ({
      title: 'Waiting for a human',
      explanation: `${match[1] ?? 'The risk tiers'}. Its pull request is open and ready, and sandwright does not merge it.`,
      action: 'Review the pull request, then approve and merge it',
      step: 'resolve',
    }),
  },
  {
    pattern: new RegExp(`^${PLAN_WAIT}`),
    explain: () => ({
      title: PLAN_WAIT_REASON,
      explanation:
        'Approve it with a +1, heart, hooray or rocket reaction on the plan comment, or the plan-ok label, from anyone with write access. Reply on the issue with changes to get a revised plan.',
      action: 'Approve it on its issue',
      step: 'resolve',
    }),
  },
  {
    pattern: /^(`[^`]+` fails on the base branch \S+), so the run didn't start/,
    explain: (match) => ({
      title: match[1] ?? 'A check fails on the base branch',
      explanation:
        'The checks fail before any agent pass, so the failure is in the project or the sandbox. The branch keeps its work.',
      action: 'Fix the check on the base branch, then continue',
      step: 'continue',
    }),
  },
  {
    pattern: /idle for (\d+) seconds/i,
    explain: (match) => ({
      title: `The agent went quiet for ${Math.round(Number(match[1]) / 60)} minutes`,
      explanation: 'It printed nothing for that long, so sandwright stopped it.',
      action: 'Retry it; if the task needs long silent steps, raise idleTimeoutSeconds',
      step: 'retry',
    }),
  },
  {
    pattern: /^Budget exceeded/,
    explain: (_match, { budget }) => ({
      title: `The batch's time budget${budgetText(budget)} ran out`,
      explanation:
        'sandwright stopped the batch at its own time limit, not your Claude plan. Set it with --budget or defaults.budget.',
      action: 'Continue, to pick up from its branch',
      step: 'continue',
    }),
  },
  {
    pattern: /^Stopped with /,
    explain: () => ({
      title: 'You stopped it',
      explanation: 'Its branch was kept, with the work so far.',
      action: 'Continue, or discard',
      step: 'continue',
    }),
  },
  {
    pattern: /it proposes a change to a guarded path/,
    explain: () => ({
      title: 'Held for your review',
      explanation:
        'Its reviewer approved a change it proposes to a path agents may not edit, such as .github/.',
      action: 'Apply its proposal to the branch, then push it yourself',
      step: 'resolve',
    }),
  },
  {
    pattern: /it changes \.github\/|defines the checks|which a check runs|looks like a secret/,
    explain: () => ({
      title: 'Held for your review',
      explanation:
        'It changes CI or the checks, or adds what looks like a secret, so sandwright did not push it.',
      action: 'Read the branch, then push it yourself',
      step: 'resolve',
    }),
  },
  {
    pattern: /^Reviewer and author disagree/,
    explain: () => ({
      title: 'Reviewer and author disagree',
      explanation: 'The review rounds ran out with the reviewer still asking for changes.',
      action: 'Answer with one tap, or a short note',
      step: 'continue',
    }),
  },
  {
    pattern: /^Review not passed/,
    explain: () => ({
      title: 'Review not passed',
      explanation: 'The reviewer still found blocking problems when its rounds ran out.',
      action: 'Read its findings, then continue or discard it',
      step: 'continue',
    }),
  },
  {
    pattern: /doesn't merge cleanly(?: into (\S+?):)?/,
    explain: (match, { prUrl }) => ({
      title: `Its pull request conflicts with ${match[1] ?? 'main'}`,
      explanation: 'Its branch and the base branch changed the same lines.',
      action: `sandwright run --pr ${pullNumber(prUrl)}`,
      step: 'resolve',
    }),
  },
  {
    pattern: /^Couldn't catch up with (\S+?): (.+)$/,
    explain: (match) => ({
      title: `Couldn't catch up with ${match[1] ?? 'main'}`,
      explanation: `Its pull request still had ${match[2] ?? 'conflicts'}.`,
      action: 'Fix its branch yourself, or continue it',
      step: 'continue',
    }),
  },
  {
    pattern: SETUP_ERROR_PATTERN,
    explain: () => ({
      title: 'Setup problem',
      explanation: 'The sandbox or a mount it needs is broken on this machine.',
      action: 'Run `sandwright doctor`',
      step: 'retry',
    }),
  },
];

// The first known cause the error matches, or the raw error with a retry.
export const explainError = (context: ErrorContext): ErrorCause => {
  const found = CAUSES.map((cause) => ({ cause, match: cause.pattern.exec(context.error) })).find(
    ({ match }) => match !== null,
  );
  return found?.match === null || found === undefined
    ? { title: context.error, explanation: null, action: 'Retry', step: 'retry' }
    : found.cause.explain(found.match, context);
};
