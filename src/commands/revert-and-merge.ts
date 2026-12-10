import type { ActionResult } from '#/actions';
import type { Exec } from '#/exec';
import { mergePullRequest } from '#/issues';
import type { Settings } from '#/shared';

// Reuses `sandwright revert`: the revert pull request opens, then merges the way the project merges.
export const revertAndMerge = async ({
  runId,
  tools,
}: {
  runId: string;
  tools: {
    gh: Exec;
    revert: (input: { runId: string }) => Promise<ActionResult<{ url: string }>>;
    settings: Settings['merge'];
  };
}) => {
  const done = await tools.revert({ runId });
  if (!done.ok) {
    throw new Error(done.reason);
  }
  await mergePullRequest({
    gh: tools.gh,
    url: done.url,
    branch: `revert/${runId}`,
    settings: tools.settings,
  });
  return done.url;
};
