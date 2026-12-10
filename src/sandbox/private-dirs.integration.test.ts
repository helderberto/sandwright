import { existsSync, statSync } from 'node:fs';
import { realpath } from 'node:fs/promises';
import { it } from './temp-dir.ts';
import { makePrivateDirs } from './private-dirs.ts';

describe('makePrivateDirs', () => {
  it('makes a real-pathed home, tmp and bin under one root', async ({ tempDir }) => {
    const dirs = makePrivateDirs(tempDir);

    expect(dirs.home).toBe(await realpath(dirs.home));
    [dirs.home, dirs.tmp, dirs.bin].forEach((dir) => {
      expect(statSync(dir).isDirectory()).toBe(true);
    });
    dirs.remove();
  });

  it('removes everything synchronously', async ({ tempDir }) => {
    const dirs = makePrivateDirs(tempDir);

    dirs.remove();

    expect(existsSync(dirs.home)).toBe(false);
    expect(existsSync(dirs.root)).toBe(false);
  });

  it('can be removed twice', async ({ tempDir }) => {
    const dirs = makePrivateDirs(tempDir);

    dirs.remove();

    expect(() => dirs.remove()).not.toThrow();
  });

  it('watches exit and fatal signals only while open', async ({ tempDir }) => {
    const before = ['exit', 'SIGINT', 'SIGTERM'].map((event) => process.listenerCount(event));

    const dirs = makePrivateDirs(tempDir);
    const during = ['exit', 'SIGINT', 'SIGTERM'].map((event) => process.listenerCount(event));
    dirs.remove();
    const after = ['exit', 'SIGINT', 'SIGTERM'].map((event) => process.listenerCount(event));

    expect(during).toEqual(before.map((count) => count + 1));
    expect(after).toEqual(before);
  });
});
