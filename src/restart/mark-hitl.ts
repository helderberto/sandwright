import type { Exec } from '#/exec';
import { READY_LABEL } from '#/issues';
import { HITL_LABEL } from './constants.ts';

// Two runs couldn't land this issue: a person looks at it now.
export const markHitl = async ({
  gh,
  issue,
  reasons,
}: {
  gh: Exec;
  issue: number;
  reasons: readonly string[];
}) => {
  await gh(['label', 'create', HITL_LABEL, '--force', '--description', 'Needs a person']);
  await gh([
    'issue',
    'edit',
    String(issue),
    '--add-label',
    HITL_LABEL,
    '--remove-label',
    READY_LABEL,
  ]);
  await gh([
    'issue',
    'comment',
    String(issue),
    '--body',
    [
      'sandwright restarted this issue once and the second run could not land either, so it is marked `hitl`.',
      '',
      ...reasons.map((reason, i) => `${i + 1}. ${reason}`),
    ].join('\n'),
  ]);
};
