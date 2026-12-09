import { randomUUID } from 'node:crypto';
import { readFile, rename, rm } from 'node:fs/promises';
import type { MainChange } from '#/shared';
import { mainChangePath } from './main-change-path.ts';

const parse = (line: string) => {
  try {
    return [JSON.parse(line) as MainChange];
  } catch {
    return [];
  }
};

// The changes a run has not read yet. Moved aside first, so a change written meanwhile is kept.
export const takeMainChanges = async ({
  dir,
  runId,
}: {
  dir: string;
  runId: string;
}): Promise<readonly MainChange[]> => {
  const path = mainChangePath({ dir, runId });
  try {
    const taken = `${path}.${randomUUID()}.taken`;
    await rename(path, taken);
    const text = await readFile(taken, 'utf8');
    await rm(taken, { force: true });
    return text
      .split('\n')
      .filter((line) => line !== '')
      .flatMap(parse);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
};
