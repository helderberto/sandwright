import { readFile, rm } from 'node:fs/promises';
import type { MainChange } from '#/shared';
import { mainChangePath } from './main-change-path.ts';

// The changes a run has not read yet. Read once, then deleted.
export const takeMainChanges = async ({
  dir,
  runId,
}: {
  dir: string;
  runId: string;
}): Promise<readonly MainChange[]> => {
  const path = mainChangePath({ dir, runId });
  try {
    const text = await readFile(path, 'utf8');
    await rm(path, { force: true });
    return text
      .split('\n')
      .filter((line) => line !== '')
      .map((line) => JSON.parse(line) as MainChange);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
};
