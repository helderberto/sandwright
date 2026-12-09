import { availableParallelism } from 'node:os';
import { systemLoad } from '#/load';
import { resolveCheckLimits, type MachineConfig } from '#/config';
import type { Gates } from '#/runners';
import { MACHINE_PATHS } from './constants.ts';

// The machine-wide turns for checks, and the load above which runs hold back.
export const checkGates = ({
  machine,
  cores = availableParallelism(),
  read = systemLoad,
}: {
  machine: MachineConfig;
  cores?: number;
  read?: () => number;
}): Gates => {
  const { maxChecks, maxLoad } = resolveCheckLimits({ machine, cores });
  return {
    checkSlots: { dir: MACHINE_PATHS.checkSlotsDir, max: maxChecks },
    load: { maxLoad, read },
  };
};
