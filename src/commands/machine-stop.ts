import { exitCode, type CheckResult } from '#/doctor';
import { RUN_STATUS, stopKind, type StopFacts } from '#/shared';
import type { RunReport } from '#/summary';

const factsOf = (result: RunReport | Error): StopFacts => {
  const outcome = result instanceof Error ? result : result.outcome;
  if (outcome instanceof Error) {
    return { status: RUN_STATUS.failed, error: outcome.message };
  }
  if (outcome.completed) {
    return { status: RUN_STATUS.done, error: null };
  }
  return {
    status: outcome.blocked === undefined ? RUN_STATUS.incomplete : RUN_STATUS.blocked,
    error: outcome.blocked ?? null,
    blockedHosts: outcome.blockedHosts ?? [],
    proposal: outcome.proposal ?? null,
  };
};

// Whether a run ended on the machine, such as a stopped VM or a memory kill, not on its task.
// The same call the triage makes on the run's record, so the two never disagree.
export const machineStop = (result: RunReport | Error) => stopKind(factsOf(result)) === 'machine';

// True once the doctor checks pass, so a retry after a machine stop has a machine to run on.
// A stopped VM starts first, since doctor only looks and a run that died with the VM never will.
export const machineReady =
  ({
    doctor,
    startVm,
  }: {
    doctor: () => Promise<readonly CheckResult[]>;
    startVm?: () => Promise<unknown>;
  }) =>
  async () => {
    try {
      await startVm?.();
      return exitCode(await doctor()) === 0;
    } catch {
      return false;
    }
  };
