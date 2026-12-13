import type { MachineSize } from '#/shared';
import { RUN_MEMORY_MB } from './constants.ts';
import type { MachineConfig } from './types.ts';

export interface CheckLimits {
  readonly maxAgents: number;
  readonly maxChecks: number;
  readonly maxLoad: number;
  readonly checkWorkers: number;
}

// What the machine file leaves out comes from the sandbox's size: an agent per CPU, as many as
// the memory holds at RUN_MEMORY_MB each, and the CPUs split between the checks. The load cap is the host's CPUs.
export const resolveCheckLimits = ({
  machine,
  size,
  hostCpus,
}: {
  machine: MachineConfig;
  size: MachineSize;
  // The load gate reads the host's load average, so it is measured in the host's CPUs.
  hostCpus: number;
}): CheckLimits => {
  const maxChecks = machine.maxChecks ?? 1;
  return {
    maxAgents:
      machine.maxAgents ??
      Math.max(1, Math.min(size.cpus, Math.floor(size.memoryMb / RUN_MEMORY_MB))),
    maxChecks,
    maxLoad: machine.maxLoad ?? hostCpus,
    checkWorkers: machine.checkWorkers ?? Math.max(1, Math.floor(size.cpus / maxChecks)),
  };
};

// The env vars common test runners read to cap their workers.
export const workerEnv = (workers: number): Readonly<Record<string, string>> => ({
  VITEST_MAX_WORKERS: String(workers),
  JEST_WORKERS: String(workers),
});
