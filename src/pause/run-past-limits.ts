import { PlanLimitError } from '#/shared';
import { clearPause, recordPause } from './pause-file.ts';
import type { PauseGate } from './types.ts';
import { waitForResume } from './wait-for-resume.ts';

export interface PauseTracker {
  readonly paused: (resumesAt: string | null) => Promise<void>;
  readonly resumed: () => Promise<void>;
}

// Runs the attempt again each time the agent stops at its plan limit, once the limit resets.
// The pause is shared through the gate's file, so every batch on the machine waits too.
export const runPastLimits = async <T>(
  { gate, signal, track }: { gate: PauseGate; signal: AbortSignal; track: PauseTracker },
  attempt: () => Promise<T>,
): Promise<T> => {
  const startedAt = new Date();
  try {
    const result = await attempt();
    await clearPause({ path: gate.path, startedAt }).catch(() => {});
    return result;
  } catch (error) {
    if (!(error instanceof PlanLimitError) || signal.aborted) {
      throw error;
    }
    await recordPause({ path: gate.path, resetAt: error.resetAt, now: new Date() });
    await track.paused(error.resetAt);
    await waitForResume({ gate, signal });
    await track.resumed();
    return runPastLimits({ gate, signal, track }, attempt);
  }
};
