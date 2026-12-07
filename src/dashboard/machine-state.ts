import type { BatchFile } from '#/batches';
import type { RunDefaults } from '#/shared';
import type { PlanUsage } from '#/usage';

export interface MachineWatch {
  readonly batchId: string;
  readonly nextCheckAt: string | null;
}

// What the dashboard shows about the whole machine: the control rail and the About settings.
export interface MachineState {
  readonly maxAgents: number | null;
  readonly defaults: Partial<RunDefaults>;
  readonly watches: readonly MachineWatch[];
  // What sandwright statusline last recorded, or null when it never has.
  readonly usage: PlanUsage | null;
}

export const NO_MACHINE_STATE: MachineState = {
  maxAgents: null,
  defaults: {},
  watches: [],
  usage: null,
};

export const machineState = ({
  maxAgents,
  defaults,
  batches,
  isAlive,
  usage,
}: {
  maxAgents: number | null;
  defaults: Partial<RunDefaults>;
  batches: readonly BatchFile[];
  isAlive: (pid: number) => boolean;
  usage: PlanUsage | null;
}): MachineState => ({
  maxAgents,
  defaults,
  watches: batches
    .filter(
      (batch) =>
        batch.options.watch && batch.endedAt === null && !batch.stopped && isAlive(batch.pid),
    )
    .map((batch) => ({ batchId: batch.id, nextCheckAt: batch.nextCheckAt })),
  usage,
});
