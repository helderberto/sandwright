import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { checkBranch, dropHandoffNote } from '#/merge';
import type { IssueRef, PullRef, Review } from '#/shared';
import { reviewSection } from './review-section.ts';

// Updates an adopted pull request: a push to its own branch, never a second pull request.
export const publishToPull = async ({
  tools,
  run,
}: {
  tools: { gh: Exec; git: Exec };
  run: {
    pull: PullRef;
    issue: IssueRef;
    secrets: readonly string[];
    labels: LabelNames;
    reviews: readonly Review[];
  };
}) => {
  const { pull, issue } = run;
  await dropHandoffNote({ git: tools.git, branch: pull.branch, then: 'push it yourself' });
  await checkBranch({
    git: tools.git,
    branch: pull.branch,
    secrets: run.secrets,
    then: 'push it yourself',
  });
  const log = await tools.git(['log', '--format=%s', `origin/${pull.branch}..${pull.branch}`]);
  const subjects = log.split('\n').filter((line) => line !== '');
  await tools.git(['push', 'origin', pull.branch]);
  await tools.gh([
    'pr',
    'comment',
    String(pull.number),
    '--body',
    [
      `sandwright picked this up again and pushed ${subjects.length} commits:\n\n${subjects.map((subject) => `- ${subject}`).join('\n')}`,
      reviewSection({ reviews: run.reviews, secrets: run.secrets }),
    ]
      .filter((part) => part !== '')
      .join('\n\n'),
  ]);
  await tools.gh(['issue', 'edit', String(issue.number), '--remove-label', run.labels.ready]);
  return pull.url;
};
