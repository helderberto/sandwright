import { systemLoad } from '#/load';
import { resolveCheckLimits, type MachineConfig } from '#/config';
import type { Gates } from '#/runners';
import { hostSize } from '#/sandbox';
import type { MachineSize } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';

// The machine-wide turns for checks, and the load above which runs hold back.
export const checkGates = ({
  machine,
  size = hostSize(),
  hostCpus = hostSize().cpus,
  read = systemLoad,
}: {
  machine: MachineConfig;
  size?: MachineSize;
  hostCpus?: number;
  read?: () => number;
}): Gates => {
  const { maxChecks, maxLoad } = resolveCheckLimits({ machine, size, hostCpus });
  return {
    checkSlots: { dir: MACHINE_PATHS.checkSlotsDir, max: maxChecks },
    load: { maxLoad, read },
  };
};

// The machine-wide cap on agents running at once.
export const agentSlots = ({ machine, size }: { machine: MachineConfig; size: MachineSize }) => ({
  dir: MACHINE_PATHS.slotsDir,
  max: resolveCheckLimits({ machine, size, hostCpus: hostSize().cpus }).maxAgents,
});
