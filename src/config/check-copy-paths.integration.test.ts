import { mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { checkCopyPaths } from './check-copy-paths.ts';

describe('checkCopyPaths', () => {
  it('accepts folders without env files, and skips what node_modules holds', async ({
    tempDir,
  }) => {
    await mkdir(join(tempDir, 'node_modules', 'pkg'), { recursive: true });
    await writeFile(join(tempDir, 'node_modules', 'pkg', '.env'), 'from a package');
    await mkdir(join(tempDir, 'apps', 'web'), { recursive: true });
    await writeFile(join(tempDir, 'apps', 'web', '.env.example'), 'A=');

    await expect(
      checkCopyPaths({ repo: tempDir, paths: ['node_modules', 'apps'] }),
    ).resolves.toBeUndefined();
  });

  it('refuses a folder that holds an env file', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'apps', 'api'), { recursive: true });
    await writeFile(join(tempDir, 'apps', 'api', '.env'), 'SECRET=1');

    await expect(checkCopyPaths({ repo: tempDir, paths: ['apps'] })).rejects.toThrow(
      '.sandwright/config.json: copyToWorktree "apps" holds apps/api/.env, an env file. Copy narrower paths',
    );
  });

  it('refuses a path that leads outside the repo through a symlink', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'repo'));
    await mkdir(join(tempDir, 'outside'));
    await symlink(join(tempDir, 'outside'), join(tempDir, 'repo', 'node_modules'));

    await expect(
      checkCopyPaths({ repo: join(tempDir, 'repo'), paths: ['node_modules'] }),
    ).rejects.toThrow(
      '.sandwright/config.json: copyToWorktree "node_modules" leads outside the repo',
    );
  });

  it('skips a path that does not exist', async ({ tempDir }) => {
    await expect(checkCopyPaths({ repo: tempDir, paths: ['missing'] })).resolves.toBeUndefined();
  });
});
