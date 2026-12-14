import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { SLOT_EXTENSION } from './constants.ts';
import { holderPid } from './slot-file.ts';

export const readSlotPids = async (dir: string): Promise<readonly number[]> => {
  const names = await readdir(dir).catch(() => []);
  const pids = await Promise.all(
    names
      .filter((name) => name.endsWith(SLOT_EXTENSION) && !name.startsWith('.'))
      .map((name) => holderPid(join(dir, name))),
  );
  return pids.filter((pid) => pid !== undefined);
};
