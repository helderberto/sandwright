import { mkdir, open, readFile, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { LockResult } from './types.ts';

const readPid = async (path: string) => {
  try {
    const { pid }: { pid?: unknown } = JSON.parse(await readFile(path, 'utf8'));
    return typeof pid === 'number' && Number.isInteger(pid) ? pid : null;
  } catch {
    return null;
  }
};

// The pid of the live runner holding the lock, or null.
export const lockHolder = async ({
  path,
  isAlive,
}: {
  path: string;
  isAlive: (pid: number) => boolean;
}) => {
  const pid = await readPid(path);
  return pid !== null && isAlive(pid) ? pid : null;
};

// O_EXCL: of two runners at once, exactly one creates the file.
const create = async ({ path, pid }: { path: string; pid: number }) => {
  try {
    const file = await open(path, 'wx');
    await file.writeFile(`${JSON.stringify({ pid, startedAt: new Date().toISOString() })}\n`);
    await file.close();
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      return false;
    }
    throw error;
  }
};

interface LockRequest {
  readonly path: string;
  readonly pid: number;
  readonly isAlive: (pid: number) => boolean;
}

// Runs with the takeover lock held, so no other runner removes the lock this one creates.
const takeOver = async (request: LockRequest): Promise<LockResult> => {
  const holder = await lockHolder(request);
  if (holder !== null) {
    return { ok: false, pid: holder };
  }
  await rm(request.path, { force: true });
  return (await create(request))
    ? { ok: true }
    : { ok: false, pid: (await lockHolder(request)) ?? request.pid };
};

// A lock whose runner is gone, or that can't be read, is taken over.
export const takeQueueLock = async (request: LockRequest): Promise<LockResult> => {
  await mkdir(dirname(request.path), { recursive: true });
  if (await create(request)) {
    return { ok: true };
  }
  const holder = await lockHolder(request);
  if (holder !== null) {
    return { ok: false, pid: holder };
  }
  const takeover = { ...request, path: `${request.path}.takeover` };
  const claimed = await takeQueueLock(takeover);
  if (!claimed.ok) {
    return claimed;
  }
  try {
    return await takeOver(request);
  } finally {
    await releaseQueueLock(takeover.path);
  }
};

export const releaseQueueLock = (path: string) => rm(path, { force: true });
