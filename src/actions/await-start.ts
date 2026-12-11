import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { isProcessAlive } from '#/run-state';
import { START_POLL_MS, START_WAIT_MS } from './constants.ts';
import { logTail } from './log-tail.ts';
import { readStartLock } from './start-lock.ts';
import type { StartOutcome } from './types.ts';

const diedReason = async (logPath: string) => {
  const tail = logTail(await readFile(logPath, 'utf8').catch(() => ''));
  return tail === '' ? 'It stopped before it was queued.' : tail;
};

// Waits for the run a start spawned to release its lock (queued), to mark it failed, or to die.
export const awaitStart = async ({
  lock,
  pid,
  logPath,
  waitMs = START_WAIT_MS,
  pollMs = START_POLL_MS,
}: {
  lock: string;
  pid: number;
  logPath: string;
  waitMs?: number;
  pollMs?: number;
}): Promise<StartOutcome> => {
  const deadline = Date.now() + waitMs;
  const poll = async (): Promise<StartOutcome> => {
    const held = await readStartLock(lock);
    if (held === null) {
      return { kind: 'queued' };
    }
    if (held.failed !== undefined) {
      return { kind: 'failed', reason: held.failed.reason ?? (await diedReason(logPath)) };
    }
    if (!isProcessAlive(pid)) {
      // It may have queued in its last moment.
      const last = await readStartLock(lock);
      if (last === null) {
        return { kind: 'queued' };
      }
      return { kind: 'failed', reason: last.failed?.reason ?? (await diedReason(logPath)) };
    }
    if (Date.now() >= deadline) {
      return { kind: 'preparing' };
    }
    await sleep(pollMs);
    return poll();
  };
  return poll();
};
