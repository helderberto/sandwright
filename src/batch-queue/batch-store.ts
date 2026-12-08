import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BATCH_EXTENSION, LOCK_EXTENSION } from './constants.ts';
import type { QueuedBatch } from './types.ts';

const repoKey = (repo: string) => createHash('sha256').update(repo).digest('hex').slice(0, 16);

// One folder per repo, one file per batch: adding and running never rewrite a shared file.
export const repoQueueDir = ({ dir, repo }: { dir: string; repo: string }) =>
  join(dir, repoKey(repo));

export const queueLockPath = ({ dir, repo }: { dir: string; repo: string }) =>
  join(dir, `${repoKey(repo)}${LOCK_EXTENSION}`);

const isBatch = (value: unknown): value is QueuedBatch => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { id, repo, argv, addedAt } = value as Readonly<Record<string, unknown>>;
  return (
    typeof id === 'string' &&
    typeof repo === 'string' &&
    typeof addedAt === 'string' &&
    Array.isArray(argv) &&
    argv.every((arg) => typeof arg === 'string')
  );
};

const readOne = async (path: string) => {
  try {
    const value: unknown = JSON.parse(await readFile(path, 'utf8'));
    return isBatch(value) ? value : null;
  } catch {
    return null;
  }
};

// Named by the time it was added, so the folder's sorted names are the queue's order.
const fileName = ({ id, addedAt }: QueuedBatch) =>
  `${String(Date.parse(addedAt)).padStart(15, '0')}-${id}${BATCH_EXTENSION}`;

export const addBatch = async ({
  dir,
  repo,
  argv,
  now,
}: {
  dir: string;
  repo: string;
  argv: readonly string[];
  now: Date;
}): Promise<QueuedBatch> => {
  const folder = repoQueueDir({ dir, repo });
  await mkdir(folder, { recursive: true });
  const batch = { id: randomUUID().slice(0, 6), repo, argv, addedAt: now.toISOString() };
  const draft = join(folder, `.${randomUUID()}.tmp`);
  await writeFile(draft, `${JSON.stringify(batch, null, 2)}\n`);
  await rename(draft, join(folder, fileName(batch)));
  return batch;
};

const batchFiles = async (folder: string) =>
  (await readdir(folder).catch(() => []))
    .filter((name) => name.endsWith(BATCH_EXTENSION) && !name.startsWith('.'))
    .toSorted();

export const listFolder = async (folder: string): Promise<readonly QueuedBatch[]> => {
  const batches = await Promise.all(
    (await batchFiles(folder)).map((name) => readOne(join(folder, name))),
  );
  return batches.filter((batch) => batch !== null);
};

export const listBatches = ({ dir, repo }: { dir: string; repo: string }) =>
  listFolder(repoQueueDir({ dir, repo }));

export const removeBatch = async ({
  dir,
  repo,
  id,
}: {
  dir: string;
  repo: string;
  id: string;
}): Promise<boolean> => {
  const folder = repoQueueDir({ dir, repo });
  const name = (await batchFiles(folder)).find((file) => file.endsWith(`-${id}${BATCH_EXTENSION}`));
  if (name === undefined) {
    return false;
  }
  await rm(join(folder, name), { force: true });
  return true;
};
