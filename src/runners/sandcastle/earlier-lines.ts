import type { Earlier, EarlierEnd } from '#/shared';
import { tail } from './checks-prompt.ts';
import { block } from './handoff-prompt.ts';

const ENDED: Readonly<Record<EarlierEnd, string>> = {
  'check-failed': 'The last run ran out of passes with a check still failing.',
  'review-not-passed':
    'The last run ran out of review rounds with the reviewer still asking for changes.',
  'out-of-passes': 'The last run ran out of passes before its agent said the task was done.',
  idle: "The last run's agent printed nothing for too long, so sandwright stopped it.",
  budget: "The batch's time budget ran out, so sandwright stopped the last run.",
  'plan-limit': "The agent's plan limit stopped the last pass. It has reset, so you carry on.",
  restart:
    "sandwright's process ended while the last run worked, after a restart or a crash. sandwright resume started this one.",
  stopped: 'Someone stopped the last run.',
  failed: 'The last run failed with an error.',
  done: 'The last run finished, and its pull request is open. This run works on it again.',
};

// What sandwright knows of the run or attempt before this one.
export const earlierLines = ({ ended, failedCheck, error }: Earlier) => [
  ended === null ? 'An earlier agent left this note on the branch.' : ENDED[ended],
  ...(failedCheck === null
    ? []
    : [
        '',
        `\`${failedCheck.command}\` failed. The end of its output:`,
        '',
        ...block(tail(failedCheck.output)),
      ]),
  ...(error === null ? [] : ['', 'Its error:', '', ...block(error)]),
  '',
  'Start with `git status` and `git log`: finish and commit any work left uncommitted.',
];
