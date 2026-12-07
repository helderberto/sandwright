import { PAUSE_POLL_MS } from './constants.ts';
import { claimProbe, readPause } from './pause-file.ts';
import type { PauseGate } from './types.ts';

// Global timers, so tests with fake timers drive the wait.
const sleep = ({ ms, signal }: { ms: number; signal: AbortSignal }) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason as Error);
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });

const mayGo = async ({ path }: PauseGate) => {
  const pause = await readPause(path);
  if (pause === null) {
    return { go: true, waitMs: 0 };
  }
  const waitMs = Date.parse(pause.until) - Date.now();
  if (waitMs > 0) {
    return { go: false, waitMs };
  }
  return {
    go: pause.resetAt !== null || (await claimProbe({ path, pause, now: new Date() })),
    waitMs: 0,
  };
};

// Resolves once no pause holds this run: none is recorded, its reset time came, or this run
// is the one that tries the agent again. Rejects when the signal aborts.
export const waitForResume = async ({
  gate,
  signal,
}: {
  gate: PauseGate;
  signal: AbortSignal;
}): Promise<void> => {
  signal.throwIfAborted();
  const { go, waitMs } = await mayGo(gate);
  if (go) {
    return;
  }
  const pollMs = gate.intervalMs ?? PAUSE_POLL_MS;
  await sleep({ ms: Math.min(Math.max(waitMs, 1), pollMs), signal });
  return waitForResume({ gate, signal });
};
