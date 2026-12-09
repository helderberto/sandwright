import { mkdir, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { realPath } from './real-path.ts';

describe('realPath', () => {
  it('resolves a symlinked folder', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'real'));
    await symlink(join(tempDir, 'real'), join(tempDir, 'link'));

    expect(realPath(join(tempDir, 'link'))).toBe(join(tempDir, 'real'));
  });

  it('resolves the folder of a path that does not exist yet', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'real'));
    await symlink(join(tempDir, 'real'), join(tempDir, 'link'));

    expect(realPath(join(tempDir, 'link', 'later', 'HEAD'))).toBe(
      join(tempDir, 'real', 'later', 'HEAD'),
    );
  });
});
