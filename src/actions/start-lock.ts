import { mkdir, open, readFile, rm, stat } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { RUN_ID_PATTERN } from '#/run-state';
import { START_LOCK_ENV, START_LOCK_EXTENSION, START_LOCK_MAX_AGE_MS } from './constants.ts';

export const startLockPath = ({ dir, runId }: { dir: string; runId: string }) => {
  if (!RUN_ID_PATTERN.test(runId)) {
    throw new Error(`Invalid run id: ${runId}`);
  }
  return join(dir, `${runId}${START_LOCK_EXTENSION}`);
};

// When the lock was asked for: its own word, or the file's age when it can't be read.
const requestedAt = async (path: string) => {
  const text = await readFile(path, 'utf8').catch(() => '');
  try {
    const { requestedAt: at } = JSON.parse(text) as { requestedAt?: unknown };
    const time = typeof at === 'string' ? Date.parse(at) : Number.NaN;
    if (!Number.isNaN(time)) {
      return time;
    }
  } catch {
    // Half written, or not ours: fall back to the file's age.
  }
  return stat(path).then(
    ({ mtimeMs }) => mtimeMs,
    () => 0,
  );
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

// False when another start holds it. One older than START_LOCK_MAX_AGE_MS is replaced.
export const takeStartLock = async ({ path, now }: { path: string; now: Date }) => {
  await mkdir(dirname(path), { recursive: true });
  if (await create({ path, now })) {
    return true;
  }
  if (now.getTime() - (await requestedAt(path)) <= START_LOCK_MAX_AGE_MS) {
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

// Runs the work, which calls release once its run is queued. If it ends first, the lock goes then.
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
  try {
    return await work(release);
  } finally {
    await release();
  }
};
