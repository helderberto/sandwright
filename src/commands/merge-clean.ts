import { mergePullRequest } from '#/issues';
import { readBaseState } from '#/merge';
import type { Settings } from '#/shared';
import type { Landing } from './publish-reports.ts';

// Checked locally first: GitHub may not have recomputed mergeability after another merge.
export const mergeClean = async ({
  tools,
  branch,
  url,
  settings,
}: {
  tools: Landing['tools'];
  branch: string;
  url: string;
  settings: Settings['merge'];
}) => {
  const { base, conflicts } = await readBaseState({ git: tools.git, branch });
  if (conflicts.length > 0) {
    throw new Error(
      `it doesn't merge cleanly into ${base}: it conflicts in ${conflicts.join(', ')}`,
    );
  }
  return mergePullRequest({ gh: tools.gh, url, branch, settings });
};
