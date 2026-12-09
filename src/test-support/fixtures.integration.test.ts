import { readdir, realpath, stat } from 'node:fs/promises';
import { it } from './fixtures.ts';

const seen: string[] = [];

describe('tempDir fixture', () => {
  it('gives each test a fresh, empty folder', async ({ tempDir }) => {
    seen.push(tempDir);
    expect(await readdir(tempDir)).toEqual([]);
  });

  it('gives the resolved path, as git prints it', async ({ tempDir }) => {
    expect(tempDir).toBe(await realpath(tempDir));
  });

  it('removes the folder after the test', async ({ tempDir }) => {
    expect(tempDir).not.toBe(seen[0]);
    await expect(stat(seen[0] ?? '')).rejects.toThrow();
  });
});
