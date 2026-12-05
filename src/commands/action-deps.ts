import { createActionDeps } from '#/actions';
import { MACHINE_PATHS } from './constants.ts';

export const actionDeps = () =>
  createActionDeps({
    runsDir: MACHINE_PATHS.runsDir,
    controlDir: MACHINE_PATHS.controlDir,
    logsDir: MACHINE_PATHS.logsDir,
  });
