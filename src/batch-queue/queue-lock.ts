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

// A lock whose runner is gone, or that can't be read, is taken over.
export const takeQueueLock = async ({
  path,
  pid,
  isAlive,
}: {
  path: string;
  pid: number;
  isAlive: (pid: number) => boolean;
}): Promise<LockResult> => {
  await mkdir(dirname(path), { recursive: true });
  if (await create({ path, pid })) {
    return { ok: true };
  }
  const holder = await lockHolder({ path, isAlive });
  if (holder !== null) {
    return { ok: false, pid: holder };
  }
  await rm(path, { force: true });
  return (await create({ path, pid })) ? { ok: true } : takeQueueLock({ path, pid, isAlive });
};

export const releaseQueueLock = (path: string) => rm(path, { force: true });
