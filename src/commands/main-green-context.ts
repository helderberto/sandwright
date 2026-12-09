import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { revertRun } from '#/actions';
import type { MachineConfig } from '#/config';
import { createExec, type Exec } from '#/exec';
import { fetchQueue, mergePullRequest } from '#/issues';
import { createSandcastlePreflight } from '#/runners';
import { actionDeps } from './action-deps.ts';
import { checkGates } from './check-gates.ts';
import { checkMain } from './check-main.ts';
import { mainGreenFor } from './main-green.ts';

// Reuses `sandwright revert`: the revert pull request opens, then merges.
const revertAndMerge = async ({ runId, repo }: { runId: string; repo: string }) => {
  const workDir = join(await mkdtemp(join(tmpdir(), 'sandwright-revert-')), 'worktree');
  const gh = createExec({ bin: 'gh', cwd: repo });
  const done = await revertRun(
    { runId },
    { ...actionDeps(), gh: (cwd) => createExec({ bin: 'gh', cwd }), workDir },
  );
  if (!done.ok) {
    throw new Error(done.reason);
  }
  await mergePullRequest({ gh, url: done.url });
  return done.url;
};

// Issues another open issue waits for: their branches merge first.
const blockingIssues = async (gh: Exec) => {
  try {
    const { blocked } = await fetchQueue({ gh });
    return [...new Set(blocked.flatMap(({ blockers }) => blockers))];
  } catch {
    return [];
  }
};

// What a batch needs to keep main green and merge the smallest branches first.
export const mainGreenContext = ({
  plan: { repo, merge },
  tools,
  secrets,
  machine,
  signal,
}: {
  plan: { repo: string; merge: boolean };
  tools: { gh: Exec; git: Exec };
  secrets: Readonly<Record<string, string>>;
  machine: MachineConfig;
  signal: AbortSignal;
}) =>
  merge
    ? {
        blocking: () => blockingIssues(tools.gh),
        mainGreen: mainGreenFor({
          checkMain: checkMain({
            preflight: createSandcastlePreflight(secrets),
            git: tools.git,
            slots: checkGates({ machine }).checkSlots,
            signal,
          }),
          revert: (runId) => revertAndMerge({ runId, repo }),
          gh: tools.gh,
          secrets: Object.values(secrets),
        }),
      }
    : {};
