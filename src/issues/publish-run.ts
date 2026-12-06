import type { Exec } from '#/exec';
import { checkBranch } from '#/merge';
import type { IssueRef } from '#/shared';
import { READY_LABEL } from './constants.ts';

export const publishRun = async ({
  tools,
  run,
}: {
  tools: { gh: Exec; git: Exec };
  // draft: false opens it ready for review, so it can be merged.
  run: { branch: string; issue: IssueRef; secrets: readonly string[]; draft: boolean };
}) => {
  const { branch, issue } = run;
  await checkBranch({ git: tools.git, branch, secrets: run.secrets, then: 'push it yourself' });
  await tools.git(['push', 'origin', branch]);
  const url = await tools.gh([
    'pr',
    'create',
    ...(run.draft ? ['--draft'] : []),
    '--head',
    branch,
    '--title',
    `${issue.title} (#${issue.number})`,
    '--body',
    `Closes #${issue.number}\n\nBuilt by sandwright.`,
  ]);
  await tools.gh(['issue', 'edit', String(issue.number), '--remove-label', READY_LABEL]);
  return url.trim();
};
