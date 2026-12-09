import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { revertRun } from '#/actions';
import type { MachineConfig, ProjectConfig } from '#/config';
import { createExec, type Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { DEFAULT_SETTINGS, type Job } from '#/shared';
import { fetchQueue, mergePullRequest } from '#/issues';
import { createJobPreflight } from '#/runners';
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
  await mergePullRequest({ gh, url: done.url, settings: DEFAULT_SETTINGS.merge });
  return done.url;
};

// Issues another open issue waits for: their branches merge first.
const blockingIssues = async ({ gh, labels }: { gh: Exec; labels: LabelNames }) => {
  try {
    const { blocked } = await fetchQueue({ gh, labels });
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
  config,
  signal,
}: {
  plan: { repo: string; merge: boolean };
  tools: { gh: Exec; git: Exec };
  secrets: Readonly<Record<string, string>>;
  config: { machine: MachineConfig; project: Pick<ProjectConfig, 'labels'> };
  signal: AbortSignal;
}) => {
  const check = checkMain({
    preflight: createJobPreflight(secrets),
    git: tools.git,
    slots: checkGates({ machine: config.machine }).checkSlots,
    signal,
  });
  return merge
    ? {
        blocking: () => blockingIssues({ gh: tools.gh, labels: config.project.labels }),
        mainIsGreen: async (job: Job) => (await check(job)) === null,
        mainGreen: mainGreenFor({
          checkMain: check,
          revert: (runId) => revertAndMerge({ runId, repo }),
          gh: tools.gh,
          secrets: Object.values(secrets),
        }),
      }
    : {};
};
