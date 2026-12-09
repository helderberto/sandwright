import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { RUN_ID_PATTERN } from '#/run-state';
import { CONTROL_EXTENSION, CONTROL_POLL_MS } from './constants.ts';
import type { ControlRequest } from './types.ts';

const requestPath = ({ dir, runId }: { dir: string; runId: string }) => {
  if (!RUN_ID_PATTERN.test(runId)) {
    throw new Error(`Invalid run id: ${runId}`);
  }
  return join(dir, `${runId}${CONTROL_EXTENSION}`);
};

// The batch's process never reads half a request: it lands under its name in one rename.
export const writeStopRequest = async ({
  dir,
  runId,
  now,
}: {
  dir: string;
  runId: string;
  now: Date;
}) => {
  const path = requestPath({ dir, runId });
  const request: ControlRequest = { action: 'stop', requestedAt: now.toISOString() };
  await mkdir(dir, { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(request)}\n`);
  await rename(temp, path);
};

const readRequest = async (path: string): Promise<ControlRequest | null | undefined> => {
  try {
    const value: unknown = JSON.parse(await readFile(path, 'utf8'));
    const request = value as Partial<ControlRequest> | null;
    return request?.action === 'stop' && typeof request.requestedAt === 'string'
      ? { action: 'stop', requestedAt: request.requestedAt }
      : null;
  } catch (error) {
    // No file: no request. Anything else is a request it can't use.
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? undefined : null;
  }
};

// Each run's request is taken once: read, then deleted. One from before the batch is stale.
// One run at a time, with onTaken called as soon as its file is gone: a later check
// that finds no file can rely on the stop having been reported.
export const takeStopRequests = async ({
  dir,
  runIds,
  since,
  onTaken,
}: {
  dir: string;
  runIds: readonly string[];
  since: string;
  onTaken?: (runId: string) => void;
}): Promise<readonly string[]> =>
  runIds.reduce<Promise<readonly string[]>>(async (previous, runId) => {
    const taken = await previous;
    const path = requestPath({ dir, runId });
    const request = await readRequest(path);
    if (request === undefined) {
      return taken;
    }
    await rm(path, { force: true });
    if (request === null || request.requestedAt < since) {
      return taken;
    }
    onTaken?.(runId);
    return [...taken, runId];
  }, Promise.resolve([]));

// Polls for this batch's requests until closed. A failed poll waits for the next one.
export const watchControl = ({
  dir,
  runIds,
  since,
  onStop,
  intervalMs = CONTROL_POLL_MS,
}: {
  dir: string;
  runIds: readonly string[];
  since: string;
  onStop: (runId: string) => void;
  intervalMs?: number;
}) => {
  const closed = new AbortController();
  const poll = async (): Promise<void> => {
    await takeStopRequests({
      dir,
      runIds,
      since,
      onTaken: (runId) => {
        if (!closed.signal.aborted) {
          onStop(runId);
        }
      },
    }).catch(() => []);
    if (closed.signal.aborted) {
      return;
    }
    const waited = await sleep(intervalMs, true, { signal: closed.signal, ref: false }).catch(
      () => false,
    );
    if (waited) {
      await poll();
    }
  };
  void poll();
  return { close: () => closed.abort() };
};
