import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { checkBranch } from '#/merge';
import {
  failFirstLine,
  type FailFirstResult,
  type FlakyTest,
  type IssueRef,
  type Review,
} from '#/shared';
import { reviewSection } from './review-section.ts';

const flakyLine = (flaky: readonly FlakyTest[]) =>
  `Flaky tests the branch did not touch, which failed a check and were rerun: ${flaky
    .map(({ file, how }) => `\`${file}\` (${how})`)
    .join(', ')}`;

const checksSection = ({
  failFirst,
  flaky,
}: {
  failFirst?: FailFirstResult;
  flaky?: readonly FlakyTest[];
}) => {
  const lines = [
    ...(failFirst === undefined ? [] : [failFirstLine(failFirst)]),
    ...(flaky === undefined || flaky.length === 0 ? [] : [flakyLine(flaky)]),
  ];
  return lines.length === 0 ? '' : `## Checks\n\n${lines.join('\n\n')}`;
};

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
    labels: LabelNames;
    draft: boolean;
    reviews: readonly Review[];
    failFirst?: FailFirstResult;
    flaky?: readonly FlakyTest[];
  };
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
    [
      `Closes #${issue.number}`,
      checksSection(run),
      reviewSection({ reviews: run.reviews, secrets: run.secrets }),
    ]
      .filter((part) => part !== '')
      .concat('Built by sandwright.')
      .join('\n\n'),
  ]);
  await tools.gh(['issue', 'edit', String(issue.number), '--remove-label', run.labels.ready]);
  return url.trim();
};
