import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { RUN_ID_PATTERN } from '#/run-state';
import { BATCH_EXTENSION } from './constants.ts';
import { parseBatchFile } from './parse-batch-file.ts';
import type { BatchFile } from './types.ts';

const batchPath = ({ dir, id }: { dir: string; id: string }) => {
  if (!RUN_ID_PATTERN.test(id)) {
    throw new Error(`Invalid batch id: ${id}`);
  }
  return join(dir, `${id}${BATCH_EXTENSION}`);
};

const parseText = (text: string) => {
  try {
    return parseBatchFile(JSON.parse(text));
  } catch {
    return null;
  }
};

// Synchronous, so a Ctrl-C handler can write it, and two updates in one process never interleave.
// A crash mid-write leaves only a temp file: the batch lands under its name in one rename.
export const writeBatchSync = ({ dir, batch }: { dir: string; batch: BatchFile }) => {
  mkdirSync(dir, { recursive: true });
  const path = batchPath({ dir, id: batch.id });
  const temp = `${path}.${process.pid}.${randomUUID()}.tmp`;
  writeFileSync(temp, `${JSON.stringify(batch, null, 2)}\n`);
  renameSync(temp, path);
};

export const updateBatchSync = ({
  dir,
  id,
  change,
}: {
  dir: string;
  id: string;
  change: (batch: BatchFile) => BatchFile;
}) => {
  const batch = parseText(readFileSync(batchPath({ dir, id }), 'utf8'));
  if (batch === null) {
    throw new Error(`Batch ${id} can't be read`);
  }
  writeBatchSync({ dir, batch: change(batch) });
};

export const readBatch = async ({ dir, id }: { dir: string; id: string }) =>
  RUN_ID_PATTERN.test(id)
    ? parseText(await readFile(batchPath({ dir, id }), 'utf8').catch(() => ''))
    : null;

export const readBatches = async (dir: string): Promise<readonly BatchFile[]> => {
  const names = await readdir(dir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  });
  const batches = await Promise.all(
    names
      .filter((name) => name.endsWith(BATCH_EXTENSION))
      .toSorted()
      .map(async (name) => parseText(await readFile(join(dir, name), 'utf8').catch(() => ''))),
  );
  return batches.filter((batch) => batch !== null);
};
