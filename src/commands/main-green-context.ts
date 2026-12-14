import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { revertRun } from '#/actions';
import type { MachineConfig, ProjectConfig } from '#/config';
import { createExec, type Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import type { Job, MachineSize, Settings } from '#/shared';
import { fetchQueue } from '#/issues';
import { fetchDefault } from '#/merge';
import { createMainPreflight } from '#/runners';
import { actionDeps } from './action-deps.ts';
import { fixMainTracker } from './fix-main-tracker.ts';
import { checkGates } from './check-gates.ts';
import { checkMain } from './check-main.ts';
import { mainGreenFor } from './main-green.ts';
import { revertAndMerge } from './revert-and-merge.ts';

const revertWith = async ({
  runId,
  repo,
  settings,
}: {
  runId: string;
  repo: string;
  settings: Settings['merge'];
}) => {
  const workDir = join(await mkdtemp(join(tmpdir(), 'sandwright-revert-')), 'worktree');
  const deps = { ...actionDeps(), gh: (cwd: string) => createExec({ bin: 'gh', cwd }), workDir };
  return revertAndMerge({
    runId,
    tools: {
      gh: createExec({ bin: 'gh', cwd: repo }),
      revert: (input) => revertRun(input, deps),
      settings,
    },
  });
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
  plan: { repo, merge, settings },
  tools,
  secrets,
  config,
  size,
  signal,
}: {
  plan: { repo: string; merge: boolean; settings: Settings };
  tools: { gh: Exec; git: Exec };
  secrets: Readonly<Record<string, string>>;
  config: { machine: MachineConfig; project: Pick<ProjectConfig, 'labels'> };
  size?: MachineSize;
  signal: AbortSignal;
}) => {
  const check = checkMain({
    preflight: createMainPreflight(secrets),
    git: tools.git,
    slots: checkGates({ machine: config.machine, size }).checkSlots,
    signal,
  });
  const tracker = fixMainTracker({
    gh: tools.gh,
    labels: config.project.labels,
    secrets: Object.values(secrets),
  });
  const fixMain = {
    red: async (failure: { command: string; output: string }) => {
      const { ref } = await fetchDefault(tools.git);
      return tracker.red({ failure, sha: (await tools.git(['rev-parse', ref])).trim() });
    },
    green: tracker.green,
  };
  return merge
    ? {
        blocking: () => blockingIssues({ gh: tools.gh, labels: config.project.labels }),
        mainIsGreen: async (job: Job) => (await check(job)) === null,
        mainGreen: mainGreenFor({
          checkMain: check,
          revert: (runId) => revertWith({ runId, repo, settings: settings.merge }),
          gh: tools.gh,
          secrets: Object.values(secrets),
          fixMain,
        }),
      }
    : {};
};
