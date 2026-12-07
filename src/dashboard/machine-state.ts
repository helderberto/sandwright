import type { BatchFile } from '#/batches';

export interface MachineWatch {
  readonly batchId: string;
  readonly nextCheckAt: string | null;
}

// What the dashboard's control rail shows about the whole machine.
export interface MachineState {
  readonly maxAgents: number | null;
  readonly watches: readonly MachineWatch[];
}

export const NO_MACHINE_STATE: MachineState = { maxAgents: null, watches: [] };

export const machineState = ({
  maxAgents,
  batches,
  isAlive,
}: {
  maxAgents: number | null;
  batches: readonly BatchFile[];
  isAlive: (pid: number) => boolean;
}): MachineState => ({
  maxAgents,
  watches: batches
    .filter(
      (batch) =>
        batch.options.watch && batch.endedAt === null && !batch.stopped && isAlive(batch.pid),
    )
    .map((batch) => ({ batchId: batch.id, nextCheckAt: batch.nextCheckAt })),
});
