import { mkdtemp, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';
import { removeTempDir } from './remove-temp-dir.ts';

export const it = test.extend<{ tempDir: string }>({
  tempDir: async ({ task }, use) => {
    const dir = await mkdtemp(join(await realpath(tmpdir()), 'sandwright-'));
    await use(dir);
    await removeTempDir({ dir, testName: task.name });
  },
});
