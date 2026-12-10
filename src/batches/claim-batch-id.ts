import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { batchStamp } from '#/job';
import { BATCH_EXTENSION } from './constants.ts';

const claim = async ({
  dir,
  stamp,
  attempt,
}: {
  dir: string;
  stamp: string;
  attempt: number;
}): Promise<string> => {
  const id = attempt === 1 ? stamp : `${stamp}-${attempt}`;
  try {
    await writeFile(join(dir, `${id}${BATCH_EXTENSION}`), '', { flag: 'wx' });
    return id;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw error;
    }
    return claim({ dir, stamp, attempt: attempt + 1 });
  }
};

// The minute's stamp, or the stamp with a counter when another batch took it.
// The empty file holds the id until the batch saves under it.
export const claimBatchId = async ({ dir, date }: { dir: string; date: Date }) => {
  await mkdir(dir, { recursive: true });
  return claim({ dir, stamp: batchStamp(date), attempt: 1 });
};
