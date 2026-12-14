import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const KEY = /^[\w.-]+$/;

const pathOf = ({ dir, key }: { dir: string; key: string }) => {
  if (!KEY.test(key) || key.startsWith('.')) {
    throw new Error(`Invalid lesson key: ${key}`);
  }
  return join(dir, key);
};

// One empty file per handled event, so a pass that dropped its rule is not paid for again.
export const lessonLedger = (dir: string) => ({
  seen: (key: string) =>
    stat(pathOf({ dir, key })).then(
      () => true,
      () => false,
    ),
  mark: async (key: string) => {
    const path = pathOf({ dir, key });
    await mkdir(dir, { recursive: true });
    await writeFile(path, '');
  },
});
