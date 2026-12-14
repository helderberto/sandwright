import { readBatches } from '#/batches';
import { expandHome, loadMachineConfig, type MachineConfig } from '#/config';
import { machineState } from '#/dashboard';
import { readFlaky } from '#/flaky';
import { readHealth } from '#/health';
import { isProjectPaused, projectStatuses } from '#/projects';
import { isProcessAlive } from '#/run-state';
import { redact } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';

// The projects the machine file lists, each repo an absolute path.
export const listedProjects = (config: MachineConfig) =>
  (config.projects ?? []).map((project) => ({
    ...project,
    repo: expandHome({ path: project.repo, home: MACHINE_PATHS.home }),
  }));

export const isWatched = async (repo: string) =>
  listedProjects(await loadMachineConfig(MACHINE_PATHS.configFile)).some(
    (project) => project.repo === repo,
  );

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
  const heldRepos = projects.flatMap(({ repo }, i) => (paused[i] === true ? [repo] : []));
  const issues = await Promise.all(
    heldRepos.map(async (repo) => ({
      repo,
      issue: (await readHealth({ dir: MACHINE_PATHS.controlDir, repo })).issue,
    })),
  );
  return projectStatuses({
    projects,
    watches: await liveWatches(),
    paused: heldRepos,
    issues: issues.flatMap(({ repo, issue }) => (issue === null ? [] : [{ repo, issue }])),
  });
};

// Each test file a project's run saw flake, for the dashboard's Since yesterday strip.
export const flakySightingsNow = async () => {
  const projects = listedProjects(await loadMachineConfig(MACHINE_PATHS.configFile));
  const lists = await Promise.all(
    projects.map(({ repo }) => readFlaky({ dir: MACHINE_PATHS.controlDir, repo })),
  );
  return lists.flatMap((list) =>
    Object.entries(list).flatMap(([file, entry]) =>
      entry.sightings.map(({ runId }) => ({ file: redact(file), runId })),
    ),
  );
};
