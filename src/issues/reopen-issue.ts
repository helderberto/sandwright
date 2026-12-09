import type { Exec } from '#/exec';
import { createRedact, type IssueRef } from '#/shared';

const OUTPUT_LINES = 40;

// Reopens an issue whose merge turned main red, with the failure as the note for the next run.
export const reopenIssue = async ({
  gh,
  run,
}: {
  gh: Exec;
  run: {
    issue: IssueRef;
    failure: { command: string; output: string };
    revert: string;
    secrets: readonly string[];
  };
}) => {
  const { issue, failure, revert, secrets } = run;
  const tail = failure.output.split('\n').slice(-OUTPUT_LINES).join('\n');
  const note = [
    `Its merge turned main red, so it was reverted by ${revert}.`,
    '',
    `\`${failure.command}\` failed on main after the merge:`,
    '',
    '```',
    createRedact(secrets)(tail),
    '```',
  ].join('\n');
  await gh(['issue', 'reopen', String(issue.number), '--comment', note]);
};
