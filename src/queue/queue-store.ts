import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { QUEUE_EXTENSION } from './constants.ts';
import type { NextChore } from '#/chores';
import type { ReadyQueue } from '#/issues';
import { parseIssueQueue, toIssueQueue } from './issue-queue.ts';
import type { IssueQueue } from './types.ts';

// One file per repo, named from its path, so each check replaces the last.
const queuePath = ({ dir, repo }: { dir: string; repo: string }) =>
  join(dir, `${createHash('sha256').update(repo).digest('hex').slice(0, 16)}${QUEUE_EXTENSION}`);

// A temp file renamed into place, so the dashboard never reads half a queue.
export const writeQueue = async ({ dir, queue }: { dir: string; queue: IssueQueue }) => {
  await mkdir(dir, { recursive: true });
  const draft = join(dir, `.${randomUUID()}.tmp`);
  await writeFile(draft, `${JSON.stringify(queue, null, 2)}\n`);
  await rename(draft, queuePath({ dir, repo: queue.repo }));
};

// A watch's poll saves what it found. A queue that fails to save costs Up next, never the watch.
export const queueSaver =
  ({
    dir,
    repo,
    chore,
  }: {
    dir: string;
    repo: string;
    // The chore due next. Without it, or when it fails, the queue has none.
    chore?: () => Promise<NextChore | undefined>;
  }) =>
  (queue: ReadyQueue) => {
    const checkedAt = new Date().toISOString();
    (async () => {
      const next = await chore?.().catch(() => undefined);
      await writeQueue({ dir, queue: toIssueQueue({ repo, checkedAt, queue, chore: next }) });
    })().catch(() => undefined);
  };

const readOne = async (path: string) => {
  try {
    return parseIssueQueue(JSON.parse(await readFile(path, 'utf8')));
  } catch {
    return null;
  }
};

export const readQueues = async (dir: string): Promise<readonly IssueQueue[]> => {
  const names = await readdir(dir).catch(() => []);
  const queues = await Promise.all(
    names
      .filter((name) => name.endsWith(QUEUE_EXTENSION) && !name.startsWith('.'))
      .map((name) => readOne(join(dir, name))),
  );
  return queues.filter((queue) => queue !== null);
};
