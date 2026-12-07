import type { FailedCommand, MainMoved } from '#/merge';
import { checksPrompt, inert, tail } from './checks-prompt.ts';

const conflicted = ({ base, conflicts }: { base: string; conflicts: readonly string[] }) => [
  `Merging \`${base}\` into your branch conflicts in:`,
  '',
  ...conflicts.map((file) => `- \`${file}\``),
  '',
  `Run \`git merge '${base}'\`, and resolve each conflict so both changes still work.`,
  'Commit the merge, run the tests that cover those files,',
  'and print the completion signal once it is committed.',
];

const failed = ({ base, command, exitCode, output }: { base: string } & FailedCommand) => [
  `sandwright merged \`${base}\` into your branch, then ran the checks.`,
  `\`${command}\` exited with ${exitCode}. The end of its output:`,
  '',
  '```text',
  inert(tail(output)),
  '```',
  '',
  "Fix the cause. Don't skip, weaken or delete tests, rules or checks to make them pass.",
  `Commit, rerun \`${command}\`, and print the completion signal only when it passes.`,
];

// The one pass a finished run gets when the default branch moved before its merge.
export const mainMovedPrompt = ({
  task,
  checks,
  base,
  failure,
}: {
  task: string;
  checks: readonly string[];
  base: string;
  failure: MainMoved;
}) =>
  [
    checksPrompt({ task, checks }).trimEnd(),
    '',
    `## \`${base}\` moved`,
    '',
    'Your work passed, but other runs merged first, so it must merge with their changes.',
    ...('conflicts' in failure
      ? conflicted({ base, conflicts: failure.conflicts })
      : failed({ base, ...failure })),
    'sandwright merges and runs every check again after that. If it still fails, a person takes over.',
    '',
  ].join('\n');
