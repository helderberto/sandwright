import type { RunRecord } from './types';

export interface MachineLoad {
  readonly active: number;
  readonly queued: number;
  readonly maxAgents: number | null;
  readonly full: boolean;
}

// Counts every project's runs: maxAgents caps the whole machine, not one repo.
export const machineLoad = (runs: readonly RunRecord[], maxAgents: number | null): MachineLoad => {
  const active = runs.filter((run) => run.status === 'running').length;
  const queued = runs.filter((run) => run.status === 'queued');
  const waitsForMachine = queued.some((run) => run.waitingFor?.reason === 'machine');
  return {
    active,
    queued: queued.length,
    maxAgents,
    full: maxAgents !== null && (active >= maxAgents || waitsForMachine),
  };
};

export const machineLoadText = ({ active, queued, maxAgents }: MachineLoad): string => {
  const load =
    maxAgents === null
      ? `${active} ${active === 1 ? 'agent' : 'agents'} active`
      : `${active} of ${maxAgents} agents active`;
  return `${load} · ${queued} queued`;
};
