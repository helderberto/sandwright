import { waitForLoad, type LoadGate } from '#/load';
import { withSlot, type Slots } from '#/slots';

// What keeps a busy machine from drowning in runs: turns for the checks, and a load cap.
export interface Gates {
  readonly checkSlots: Slots;
  readonly load: LoadGate;
}

interface Waiting {
  readonly gates: Gates;
  readonly signal: AbortSignal;
  readonly trackWait: (why: string) => Promise<void>;
}

// Holds an agent's start while the machine is overloaded.
export const loadTurn = ({ gates, signal, trackWait }: Waiting) =>
  waitForLoad({ gate: gates.load, signal, onWait: trackWait });

// Runs the work once a machine-wide check slot is free and the load is low enough.
export const checkTurn =
  ({ holder, ...waiting }: Waiting & { holder: string }) =>
  <T>(work: () => Promise<T>): Promise<T> =>
    withSlot(
      {
        slots: waiting.gates.checkSlots,
        holder: { pid: process.pid, runId: holder },
        signal: waiting.signal,
        onWait: () => waiting.trackWait('Waiting for a check slot'),
      },
      async () => {
        await loadTurn(waiting);
        return work();
      },
    );
