import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import type { FollowUp } from './types.ts';

const PREFIX = 'Check by hand: ';

// An issue an agent can pick up, for what a person found failing on a follow-up. Its url.
export const openFixIssue = async ({
  gh,
  run,
}: {
  gh: Exec;
  run: { followUp: FollowUp; note: string; labels: LabelNames };
}) => {
  const { followUp, note, labels } = run;
  const task = followUp.title.startsWith(PREFIX)
    ? followUp.title.slice(PREFIX.length)
    : followUp.title;
  const links = [
    followUp.runId === null ? null : `Run: ${followUp.runId}`,
    followUp.pr === null ? null : `Pull request: ${followUp.pr}`,
    followUp.original === null ? null : `Original issue: #${followUp.original}`,
    `Follow-up: ${followUp.url}`,
  ].filter((line) => line !== null);
  const url = await gh([
    'issue',
    'create',
    '--label',
    labels.ready,
    '--title',
    `Fix: ${task}`,
    '--body',
    [
      'A person checked this by hand and it failed.',
      `## What failed\n\n${note === '' ? 'No note given.' : note}`,
      `## Original criteria\n\n${followUp.criteria.map(({ text }) => `- [ ] ${text}`).join('\n')}`,
      links.join('\n'),
      'Built by sandwright.',
    ].join('\n\n'),
  ]);
  return url.trim();
};
