import { exitCode, type CheckResult } from '#/doctor';
import { isMachineError } from '#/shared';
import type { RunReport } from '#/summary';

// Whether a run ended on the machine, such as a stopped VM or a memory kill, not on its task.
export const machineStop = (result: RunReport | Error) => {
  const error = result instanceof Error ? result : result.outcome;
  return error instanceof Error && isMachineError(error.message);
};

// True once the doctor checks pass, so a retry after a machine stop has a machine to run on.
export const machineReady = (doctor: () => Promise<readonly CheckResult[]>) => async () => {
  try {
    return exitCode(await doctor()) === 0;
  } catch {
    return false;
  }
};
