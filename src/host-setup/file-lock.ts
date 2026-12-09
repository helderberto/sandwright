import { open, rm, stat } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const RETRY_MS = 25;
const GIVE_UP_MS = 15_000;
const STALE_MS = 30_000;

const isExists = (error: unknown) => (error as NodeJS.ErrnoException).code === 'EEXIST';

const dropStale = async (lock: string) => {
  const info = await stat(lock).catch(() => null);
  if (info !== null && Date.now() - info.mtimeMs > STALE_MS) {
    await rm(lock, { force: true });
  }
};

const acquire = async ({ lock, waitedMs }: { lock: string; waitedMs: number }): Promise<void> => {
  try {
    await (await open(lock, 'wx', 0o600)).close();
  } catch (error) {
    if (!isExists(error) || waitedMs >= GIVE_UP_MS) {
      throw new Error(`Could not lock ${lock}`, { cause: error });
    }
    await dropStale(lock);
    await sleep(RETRY_MS);
    await acquire({ lock, waitedMs: waitedMs + RETRY_MS });
  }
};

// One holder at a time across processes: the lock is a file only one of them can create.
export const withFileLock = async <T>({
  lock,
  work,
}: {
  lock: string;
  work: () => Promise<T>;
}): Promise<T> => {
  await acquire({ lock, waitedMs: 0 });
  try {
    return await work();
  } finally {
    await rm(lock, { force: true });
  }
};
