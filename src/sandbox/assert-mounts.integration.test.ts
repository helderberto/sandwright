import { mkdir, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { assertMounts } from './assert-mounts.ts';
import { it } from './temp-dir.ts';

describe('assertMounts', () => {
  it('accepts a folder outside the home that holds no .git', async ({ tempDir }) => {
    const tool = join(tempDir, 'tool');
    await mkdir(tool);

    expect(() => assertMounts({ paths: [tool], home: join(tempDir, 'home') })).not.toThrow();
  });

  it('refuses the home', async ({ tempDir }) => {
    expect(() => assertMounts({ paths: [tempDir], home: tempDir })).toThrow(/Refusing to mount/);
  });

  it('refuses a folder that holds a .git', async ({ tempDir }) => {
    await mkdir(join(tempDir, '.git'));

    expect(() => assertMounts({ paths: [tempDir], home: '/nowhere' })).toThrow(/\.git/);
  });

  it('says why a folder holding a .git is refused', async ({ tempDir }) => {
    await mkdir(join(tempDir, '.git'));

    expect(() => assertMounts({ paths: [tempDir], home: '/nowhere' })).toThrow(
      `Refusing to mount ${tempDir} holds a .git, so it would expose a repo's control files`,
    );
  });

  it('sees through a symlink to the home', async ({ tempDir }) => {
    const home = join(tempDir, 'home');
    await mkdir(home);
    await symlink(home, join(tempDir, 'innocent'));

    expect(() => assertMounts({ paths: [join(tempDir, 'innocent')], home })).toThrow(
      /Refusing to mount/,
    );
  });

  it('accepts a path that does not exist yet, leaving bwrap to say so', async ({ tempDir }) => {
    expect(() =>
      assertMounts({ paths: [join(tempDir, 'missing')], home: join(tempDir, 'home') }),
    ).not.toThrow();
  });
});
