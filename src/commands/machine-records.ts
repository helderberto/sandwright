import { readRunRecords } from '#/run-state';
import { MACHINE_PATHS } from './constants.ts';

export const machineRecords = () => readRunRecords({ dir: MACHINE_PATHS.runsDir });
