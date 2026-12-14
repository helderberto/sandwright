import { randomUUID } from 'node:crypto';
import { link, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isProcessAlive } from '#/run-state';
import type { SlotHolder } from './types.ts';

// Undefined when the file is gone or isn't a slot.
export const holderPid = async (path: string) => {
  try {
    const { pid } = JSON.parse(await readFile(path, 'utf8')) as { pid?: unknown };
    return typeof pid === 'number' ? pid : undefined;
  } catch {
    return undefined;
  }
};

// The whole file appears at once, and link fails if another holder has the slot.
export const createSlot = async ({ path, holder }: { path: string; holder: SlotHolder }) => {
  const draft = join(dirname(path), `.${randomUUID()}.tmp`);
  await writeFile(draft, `${JSON.stringify(holder)}\n`);
  try {
    await link(draft, path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      return false;
    }
    throw error;
  } finally {
    await rm(draft, { force: true });
  }
};

// Moves a dead holder's file aside first, so two reclaims never free the same slot twice.
// If a live holder took the slot meanwhile, its file goes back.
export const reclaimSlot = async (path: string) => {
  const pid = await holderPid(path);
  if (pid !== undefined && isProcessAlive(pid)) {
    return false;
  }
  const aside = `${path}.${randomUUID()}.tmp`;
  const moved = await rename(path, aside).then(
    () => true,
    () => false,
  );
  if (!moved) {
    return false;
  }
  const movedPid = await holderPid(aside);
  if (movedPid !== undefined && isProcessAlive(movedPid)) {
    await link(aside, path).catch(() => {});
  }
  await rm(aside, { force: true });
  return true;
};
