import type { Exec } from '#/exec';
import { checklistSection } from './publish-follow-up.ts';

// A pull request already open when the run turned out to touch a held path: back to a draft, with why.
export const holdPull = async ({
  gh,
  run,
}: {
  gh: Exec;
  run: { pr: string; criteria: readonly string[]; secrets: readonly string[] };
}) => {
  await gh(['pr', 'ready', run.pr, '--undo']);
  await gh([
    'pr',
    'comment',
    run.pr,
    '--body',
    [
      'sandwright turned this pull request into a draft: the run touches a path in `holdPaths`, and criteria only a person can check remain. Check them, then mark it ready.',
      checklistSection({ criteria: run.criteria, secrets: run.secrets }),
    ].join('\n\n'),
  ]);
};
