import { basename } from 'node:path';
import type { CheckResult } from '#/doctor';
import { RECHECK_MS, STREAK } from './constants.ts';
import type { HealthReport, Streak } from './types.ts';

const RECHECKS = `The watch rechecks every ${RECHECK_MS / 60_000} minutes and resumes by itself once the cause clears, then closes this issue.`;
const BY_HAND =
  'Fix the cause, then close this issue or resume the project in the dashboard. The watch restarts and counts again from there.';

// The report for a streak. auto says whether the watch can recheck its cause.
export const streakReport = ({
  streak,
  repo,
  auto,
}: {
  streak: Streak;
  repo: string;
  auto: boolean;
}): HealthReport => ({
  title: `Factory health: ${STREAK} runs in ${basename(repo)} failed the same way`,
  body: [
    `The last ${STREAK} runs in ${basename(repo)} ended the same way, so sandwright paused its watch.`,
    '',
    `Cause: \`${streak.cause}\``,
    '',
    'Runs:',
    ...streak.runs.map(({ id, branch, status }) => `- \`${id}\` (${status}) on \`${branch}\``),
    '',
    auto ? RECHECKS : BY_HAND,
  ].join('\n'),
});

export const machineReport = ({
  check,
  repo,
}: {
  check: CheckResult;
  repo: string;
}): HealthReport => ({
  title: `Factory health: the machine can't run ${basename(repo)}`,
  body: [
    `Runs in ${basename(repo)} keep stopping on the machine, so sandwright paused its watch.`,
    '',
    `Cause: the doctor check \`${check.label}\` fails: ${check.detail}`,
    ...(check.fix === null ? [] : ['', `Fix: ${check.fix}`]),
    '',
    RECHECKS,
  ].join('\n'),
});
