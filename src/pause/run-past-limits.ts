import { PlanLimitError } from '#/shared';
import { clearPause, recordPause } from './pause-file.ts';
import type { PauseGate } from './types.ts';
import { waitForResume } from './wait-for-resume.ts';

export interface PauseTracker {
  readonly paused: (resumesAt: string | null) => Promise<void>;
  readonly resumed: () => Promise<void>;
}

interface PastLimits {
  readonly gate: PauseGate;
  readonly signal: AbortSignal;
  readonly track: PauseTracker;
}

// resumed: the attempt before this one stopped at the plan limit.
const attemptPastLimits = async <T>({
  limits,
  attempt,
  resumed,
}: {
  limits: PastLimits;
  attempt: (resumed: boolean) => Promise<T>;
  resumed: boolean;
}): Promise<T> => {
  const { gate, signal, track } = limits;
  const startedAt = new Date();
  try {
    const result = await attempt(resumed);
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
    return attemptPastLimits({ limits, attempt, resumed: true });
  }
};

// Runs the attempt again each time the agent stops at its plan limit, once the limit resets.
// The pause is shared through the gate's file, so every batch on the machine waits too.
export const runPastLimits = <T>(
  limits: PastLimits,
  attempt: (resumed: boolean) => Promise<T>,
): Promise<T> => attemptPastLimits({ limits, attempt, resumed: false });
