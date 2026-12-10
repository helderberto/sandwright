import type { MachineConfig } from './types.ts';

export interface CheckLimits {
  readonly maxChecks: number;
  readonly maxLoad: number;
  readonly checkWorkers: number;
}

export const resolveCheckLimits = ({
  machine,
  cores,
}: {
  machine: MachineConfig;
  cores: number;
}): CheckLimits => {
  const maxChecks = machine.maxChecks ?? 1;
  return {
    maxChecks,
    maxLoad: machine.maxLoad ?? cores,
    checkWorkers: machine.checkWorkers ?? Math.max(1, Math.floor(cores / maxChecks)),
  };
};

// The env vars common test runners read to cap their workers.
export const workerEnv = (workers: number): Readonly<Record<string, string>> => ({
  VITEST_MAX_WORKERS: String(workers),
  JEST_WORKERS: String(workers),
});
