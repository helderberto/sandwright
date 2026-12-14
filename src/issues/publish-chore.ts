import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { checkBranch, dropHandoffNote } from '#/merge';
import type { Review, Settings } from '#/shared';
import { reviewSection } from './review-section.ts';

// Opens the pull request of a scheduled brief. It closes no issue, and carries the chore label.
export const publishChore = async ({
  tools,
  run,
}: {
  tools: { gh: Exec; git: Exec };
  run: {
    branch: string;
    chore: string;
    secrets: readonly string[];
    labels: LabelNames;
    pullRequest: Settings['pullRequest'];
    draft: boolean;
    reviews: readonly Review[];
  };
}) => {
  const { branch } = run;
  await dropHandoffNote({ git: tools.git, branch, then: 'push it yourself' });
  await checkBranch({ git: tools.git, branch, secrets: run.secrets, then: 'push it yourself' });
  await tools.git(['push', 'origin', branch]);
  const url = await tools.gh([
    'pr',
    'create',
    ...(run.draft || run.pullRequest.draft ? ['--draft'] : []),
    ...[...run.pullRequest.labels, run.labels.chore].flatMap((label) => ['--label', label]),
    '--head',
    branch,
    '--title',
    `chore: ${run.chore}`,
    '--body',
    [reviewSection({ reviews: run.reviews, secrets: run.secrets }), 'Built by sandwright.']
      .filter((part) => part !== '')
      .join('\n\n'),
  ]);
  return url.trim();
};
