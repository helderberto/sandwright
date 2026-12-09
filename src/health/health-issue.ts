import { basename } from 'node:path';
import type { Exec } from '#/exec';
import { ensureLabel, type LabelNames } from '#/labels';
import { STREAK } from './constants.ts';
import type { Streak } from './types.ts';

const body = ({ streak, repo }: { streak: Streak; repo: string }) =>
  [
    `The last ${STREAK} runs in ${basename(repo)} ended the same way, so sandwright paused its watch.`,
    '',
    `Cause: \`${streak.cause}\``,
    '',
    'Runs:',
    ...streak.runs.map(({ id, branch, status }) => `- \`${id}\` (${status}) on \`${branch}\``),
    '',
    'Fix the cause, then close this issue or resume the project in the dashboard. The watch restarts and counts again from there.',
  ].join('\n');

// The one issue for the streak, labelled as the health label. Returns its number.
export const openHealthIssue = async ({
  gh,
  streak,
  repo,
  labels,
}: {
  gh: Exec;
  streak: Streak;
  repo: string;
  labels: LabelNames;
}): Promise<number> => {
  const label = await ensureLabel({ gh, names: labels, role: 'health' });
  const output = await gh([
    'issue',
    'create',
    '--title',
    `Factory health: ${STREAK} runs in ${basename(repo)} failed the same way`,
    '--label',
    label,
    '--body',
    body({ streak, repo }),
  ]);
  const number = /\/issues\/(\d+)/.exec(output)?.[1];
  if (number === undefined) {
    throw new Error(`gh issue create gave no issue number: ${output.trim()}`);
  }
  return Number(number);
};

export const isIssueClosed = async ({ gh, number }: { gh: Exec; number: number }) => {
  const { state }: { state: string } = JSON.parse(
    await gh(['issue', 'view', String(number), '--json', 'state']),
  );
  return state === 'CLOSED';
};
