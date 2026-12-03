import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "vitest";

export const it = test.extend<{ tempDir: string }>({
  // Vitest reads fixture names from the first argument, so it must be a pattern.
  // eslint-disable-next-line no-empty-pattern
  tempDir: async ({}, use) => {
    const dir = await mkdtemp(join(tmpdir(), "sandwright-"));
    await use(dir);
    await rm(dir, { recursive: true, force: true });
  },
});
