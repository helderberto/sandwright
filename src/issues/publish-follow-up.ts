import type { Exec } from '#/exec';
import { createRedact, type IssueRef } from '#/shared';
import { HITL_LABEL } from './constants.ts';

// Criteria are agent text: masked, with no mention or markup GitHub would act on.
const inert = ({ text, redact }: { text: string; redact: (text: string) => string }) =>
  redact(text).replaceAll('@', '@​').replaceAll('`', 'ʼ');

export const checklistSection = ({
  criteria,
  secrets,
}: {
  criteria: readonly string[];
  secrets: readonly string[];
}) => {
  const redact = createRedact(secrets);
  return [
    '## Criteria only a person can check',
    '',
    ...criteria.map((text) => `- [ ] ${inert({ text, redact })}`),
  ].join('\n');
};

// One issue on the host for what a person must check after the merge. Nothing in the sandbox calls it.
export const publishFollowUp = async ({
  gh,
  run,
}: {
  gh: Exec;
  run: {
    issue: IssueRef;
    pr: string;
    criteria: readonly string[];
    secrets: readonly string[];
  };
}) => {
  const { issue, pr, criteria, secrets } = run;
  const url = await gh([
    'issue',
    'create',
    '--label',
    HITL_LABEL,
    '--title',
    `Check by hand: ${issue.title} (#${issue.number})`,
    '--body',
    [
      checklistSection({ criteria, secrets }),
      `Pull request: ${pr}\nOriginal issue: #${issue.number}`,
      'Tick each box once you checked it. If one fails, write what failed in a comment.',
      'Built by sandwright.',
    ].join('\n\n'),
  ]);
  return url.trim();
};
