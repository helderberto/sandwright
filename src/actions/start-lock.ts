import { mkdir, open, readFile, rm, stat } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { isProcessAlive, RUN_ID_PATTERN } from '#/run-state';
import { errorMessage } from '#/shared';
import { START_LOCK_ENV, START_LOCK_EXTENSION, START_LOCK_MAX_AGE_MS } from './constants.ts';

export const startLockPath = ({ dir, runId }: { dir: string; runId: string }) => {
  if (!RUN_ID_PATTERN.test(runId)) {
    throw new Error(`Invalid run id: ${runId}`);
  }
  return join(dir, `${runId}${START_LOCK_EXTENSION}`);
};

export interface StartLockFile {
  readonly pid?: number;
  readonly requestedAt?: string;
  // The sandwright run process the start spawned.
  readonly childPid?: number;
  // Set by that process when it ended before queuing its run.
  readonly failed?: { readonly reason: string | null; readonly at: string };
}

// The lock's content: null when it's gone, empty when it can't be read.
export const readStartLock = async (path: string): Promise<StartLockFile | null> => {
  const text = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) =>
    error.code === 'ENOENT' ? null : '',
  );
  if (text === null) {
    return null;
  }
  try {
    return JSON.parse(text) as StartLockFile;
  } catch {
    // Half written, or not ours.
    return {};
  }
};

// Rewrites a lock in place, and does nothing when it's gone: a released lock stays released.
const updateStartLock = async ({
  path,
  change,
}: {
  path: string;
  change: (lock: StartLockFile) => StartLockFile;
}) => {
  const file = await open(path, 'r+').catch(() => null);
  if (file === null) {
    return;
  }
  try {
    const lock = await readStartLock(path);
    await file.truncate(0);
    await file.writeFile(`${JSON.stringify(change(lock ?? {}))}\n`);
  } finally {
    await file.close();
  }
};

export const recordStartPid = ({ path, pid }: { path: string; pid: number }) =>
  updateStartLock({ path, change: (lock) => ({ ...lock, childPid: pid }) });

const markStartFailed = ({ path, reason }: { path: string; reason: string | null }) =>
  updateStartLock({
    path,
    change: (lock) => ({ ...lock, failed: { reason, at: new Date().toISOString() } }),
  });

// When the lock was asked for: its own word, or the file's age when it can't be read.
const requestedAt = async ({ path, lock }: { path: string; lock: StartLockFile | null }) => {
  const time = Date.parse(lock?.requestedAt ?? '');
  if (!Number.isNaN(time)) {
    return time;
  }
  return stat(path).then(
    ({ mtimeMs }) => mtimeMs,
    () => 0,
  );
};

// Free when its start failed or its child is gone. With no child on record, when it's old.
const isStale = async ({ path, now }: { path: string; now: Date }) => {
  const lock = await readStartLock(path);
  if (lock?.failed !== undefined) {
    return true;
  }
  if (lock?.childPid !== undefined) {
    return !isProcessAlive(lock.childPid);
  }
  return now.getTime() - (await requestedAt({ path, lock })) > START_LOCK_MAX_AGE_MS;
};

// O_EXCL: of two starts at once, exactly one creates the file.
const create = async ({ path, now }: { path: string; now: Date }) => {
  try {
    const file = await open(path, 'wx');
    await file.writeFile(
      `${JSON.stringify({ pid: process.pid, requestedAt: now.toISOString() })}\n`,
    );
    await file.close();
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      return false;
    }
    throw error;
  }
};

// False when another start holds it. A failed one, or one whose child died, is replaced.
// So is one with no child on record older than START_LOCK_MAX_AGE_MS.
export const takeStartLock = async ({ path, now }: { path: string; now: Date }) => {
  await mkdir(dirname(path), { recursive: true });
  if (await create({ path, now })) {
    return true;
  }
  if (!(await isStale({ path, now }))) {
    return false;
  }
  await rm(path, { force: true });
  return create({ path, now });
};

export const releaseStartLock = (path: string) => rm(path, { force: true });

// Only a lock file directly in the control folder: the variable can never name another file.
export const startLockFromEnv = ({
  env,
  dir,
}: {
  env: Readonly<Record<string, string | undefined>>;
  dir: string;
}) => {
  const lock = env[START_LOCK_ENV];
  if (lock === undefined || resolve(dirname(lock)) !== resolve(dir)) {
    return null;
  }
  const name = basename(lock);
  const runId = name.slice(0, -START_LOCK_EXTENSION.length);
  return name.endsWith(START_LOCK_EXTENSION) && RUN_ID_PATTERN.test(runId)
    ? startLockPath({ dir, runId })
    : null;
};

// Runs the work, which calls release once its run is queued. If it ends first, the lock stays,
// marked failed, so whoever started it can tell.
export const holdStartLock = async <T>(
  lock: string | null,
  work: (release: () => Promise<void>) => Promise<T>,
): Promise<T> => {
  const released = new AbortController();
  const release = async () => {
    if (lock === null || released.signal.aborted) {
      return;
    }
    released.abort();
    await releaseStartLock(lock);
  };
  const fail = async (reason: string | null) => {
    if (lock === null || released.signal.aborted) {
      return;
    }
    await markStartFailed({ path: lock, reason });
  };
  const result = await work(release).catch(async (error: unknown) => {
    await fail(errorMessage(error));
    throw error;
  });
  await fail(null);
  return result;
};
