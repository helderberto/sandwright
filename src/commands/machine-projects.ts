import { readBatches } from '#/batches';
import { expandHome, loadMachineConfig, type MachineConfig } from '#/config';
import { machineState } from '#/dashboard';
import { isProjectPaused, projectStatuses } from '#/projects';
import { isProcessAlive } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';

// The projects the machine file lists, each repo an absolute path.
export const listedProjects = (config: MachineConfig) =>
  (config.projects ?? []).map((project) => ({
    ...project,
    repo: expandHome({ path: project.repo, home: MACHINE_PATHS.home }),
  }));

// The watches running now, in any process.
export const liveWatches = async () =>
  machineState({
    maxAgents: null,
    defaults: {},
    batches: await readBatches(MACHINE_PATHS.batchesDir),
    isAlive: isProcessAlive,
    usage: null,
    queues: [],
    batchQueues: [],
  }).watches;

export const projectStatusesNow = async () => {
  const projects = listedProjects(await loadMachineConfig(MACHINE_PATHS.configFile));
  const paused = await Promise.all(
    projects.map(({ repo }) => isProjectPaused({ dir: MACHINE_PATHS.controlDir, repo })),
  );
  return projectStatuses({
    projects,
    watches: await liveWatches(),
    paused: projects.flatMap(({ repo }, i) => (paused[i] === true ? [repo] : [])),
  });
};
