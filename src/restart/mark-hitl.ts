import type { Exec } from '#/exec';
import { ensureLabel, type LabelNames } from '#/labels';

// Two runs couldn't land this issue: a person looks at it now.
export const markHitl = async ({
  gh,
  issue,
  reasons,
  labels,
}: {
  gh: Exec;
  issue: number;
  reasons: readonly string[];
  labels: LabelNames;
}) => {
  const human = await ensureLabel({ gh, names: labels, role: 'human' });
  await gh(['issue', 'edit', String(issue), '--add-label', human, '--remove-label', labels.ready]);
  await gh([
    'issue',
    'comment',
    String(issue),
    '--body',
    [
      `sandwright restarted this issue once and the second run could not land either, so it is marked \`${human}\`.`,
      '',
      ...reasons.map((reason, i) => `${i + 1}. ${reason}`),
    ].join('\n'),
  ]);
};
