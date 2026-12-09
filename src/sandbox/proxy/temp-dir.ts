import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';

// The proxy folder's own tempDir fixture: it may not import from the module above it.
export const it = test.extend<{ tempDir: string }>({
  tempDir: async ({ task }, use) => {
    const dir = await mkdtemp(join(await realpath(tmpdir()), 'sandwright-proxy-'));
    await use(dir);
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }).catch(
      (error: unknown) => {
        throw new Error(`"${task.name}" left work writing to ${dir}`, { cause: error });
      },
    );
  },
});
