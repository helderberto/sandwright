import type { Exec } from '#/exec';
import { checkBranch } from '#/merge';
import { failFirstLine, type FailFirstResult, type IssueRef, type Review } from '#/shared';
import { READY_LABEL } from './constants.ts';
import { checklistSection } from './publish-follow-up.ts';
import { reviewSection } from './review-section.ts';

export const publishRun = async ({
  tools,
  run,
}: {
  tools: { gh: Exec; git: Exec };
  // draft: false opens it ready for review, so it can be merged.
  run: {
    branch: string;
    issue: IssueRef;
    secrets: readonly string[];
    draft: boolean;
    reviews: readonly Review[];
    failFirst?: FailFirstResult;
    // Criteria only a person can check, on a run held for them: a draft that leaves the issue open.
    held?: readonly string[];
  };
}) => {
  const { branch, issue } = run;
  await checkBranch({ git: tools.git, branch, secrets: run.secrets, then: 'push it yourself' });
  await tools.git(['push', 'origin', branch]);
  const url = await tools.gh([
    'pr',
    'create',
    ...(run.draft || run.held !== undefined ? ['--draft'] : []),
    '--head',
    branch,
    '--title',
    `${issue.title} (#${issue.number})`,
    '--body',
    [
      `${run.held === undefined ? 'Closes' : 'Refs'} #${issue.number}`,
      run.held === undefined ? '' : checklistSection({ criteria: run.held, secrets: run.secrets }),
      run.failFirst === undefined ? '' : `## Checks\n\n${failFirstLine(run.failFirst)}`,
      reviewSection({ reviews: run.reviews, secrets: run.secrets }),
    ]
      .filter((part) => part !== '')
      .concat('Built by sandwright.')
      .join('\n\n'),
  ]);
  await tools.gh(['issue', 'edit', String(issue.number), '--remove-label', READY_LABEL]);
  return url.trim();
};
