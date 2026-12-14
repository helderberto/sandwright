import { setTimeout } from 'node:timers/promises';
import type { Running, Settled, Sleep } from './types.ts';

const realSleep: Sleep = ({ ms, signal }) =>
  setTimeout(ms, undefined, { signal }).catch(() => undefined);

// A wait ends early when a run finishes. Its timer stops then, so it never holds the process.
export const nextEvent = async <R>({
  ms,
  running,
  signal,
  sleep = realSleep,
}: {
  ms: number;
  running: readonly Running<R>[];
  signal: AbortSignal;
  sleep?: Sleep | undefined;
}): Promise<Settled<R> | null> => {
  const woken = new AbortController();
  const timer = sleep({ ms, signal: AbortSignal.any([signal, woken.signal]) }).then(() => null);
  const event = await Promise.race([timer, ...running.map(({ settled }) => settled)]);
  woken.abort();
  return event;
};
