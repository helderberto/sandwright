import { createExec, createHostGit } from '#/exec';
import { readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';

// What a run uses on the host: gh, git, and the run records.
export const hostTools = (repo: string) => ({
  gh: createExec({ bin: 'gh', cwd: repo }),
  git: createHostGit(repo),
  records: () => readRunRecords({ dir: MACHINE_PATHS.runsDir }),
});

export { landingFor } from './landing-for.ts';
export { mainGreenContext } from './main-green-context.ts';
export { watchQueue } from './watch-queue.ts';
