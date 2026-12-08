import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { listFolder } from './batch-store.ts';
import { LOCK_EXTENSION } from './constants.ts';
import { lockHolder } from './queue-lock.ts';
import type { BatchQueue } from './types.ts';

const readFolder = async ({
  dir,
  name,
  isAlive,
}: {
  dir: string;
  name: string;
  isAlive: (pid: number) => boolean;
}): Promise<BatchQueue | null> => {
  const batches = await listFolder(join(dir, name));
  const repo = batches[0]?.repo;
  if (repo === undefined) {
    return null;
  }
  const runner = await lockHolder({ path: join(dir, `${name}${LOCK_EXTENSION}`), isAlive });
  return { repo, runner, batches };
};

// Every repo's queue that has batches waiting, for the dashboard.
export const readBatchQueues = async ({
  dir,
  isAlive,
}: {
  dir: string;
  isAlive: (pid: number) => boolean;
}): Promise<readonly BatchQueue[]> => {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const queues = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => readFolder({ dir, name, isAlive })),
  );
  return queues.filter((queue) => queue !== null);
};
