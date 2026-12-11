import { rm } from 'node:fs/promises';
import { it } from './temp-dir.ts';

vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>();
  return {
    ...fs,
    rmSync: vi.fn(() => {
      throw Object.assign(new Error('ENOTEMPTY, Directory not empty'), { code: 'ENOTEMPTY' });
    }),
  };
});

const { makePrivateDirs } = await import('./private-dirs.ts');

describe('makePrivateDirs remove', () => {
  it('leaves a folder something still writes in, instead of throwing', async ({ tempDir }) => {
    const dirs = makePrivateDirs(tempDir);
    onTestFinished(() => rm(dirs.root, { recursive: true, force: true }));

    expect(() => dirs.remove()).not.toThrow();
  });
});
