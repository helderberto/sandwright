import { mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { nestedGit, NESTED_GIT_DEPTH } from './nested-git.ts';
import { it } from './temp-dir.ts';

const deep = (root: string, levels: number) =>
  join(root, ...Array.from({ length: levels }, (_, index) => `d${index}`));

describe('nestedGit', () => {
  it('finds a .git folder in a plugin clone', async ({ tempDir }) => {
    const plugin = join(tempDir, 'plugins', 'virtualenv');
    await mkdir(join(plugin, '.git'), { recursive: true });

    expect(nestedGit({ roots: [tempDir] })).toEqual([
      { path: join(plugin, '.git'), directory: true },
    ]);
  });

  it('finds a .git file, which points at a repo elsewhere', async ({ tempDir }) => {
    const plugin = join(tempDir, 'plugin');
    await mkdir(plugin);
    await writeFile(join(plugin, '.git'), 'gitdir: /elsewhere\n');

    expect(nestedGit({ roots: [tempDir] })).toEqual([
      { path: join(plugin, '.git'), directory: false },
    ]);
  });

  it('finds nothing in a folder without a .git', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'a', 'b'), { recursive: true });

    expect(nestedGit({ roots: [tempDir] })).toEqual([]);
  });

  it('does not look inside a .git it found', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'a', '.git', 'modules', 'x', '.git'), { recursive: true });

    expect(nestedGit({ roots: [tempDir] })).toEqual([
      { path: join(tempDir, 'a', '.git'), directory: true },
    ]);
  });

  it('stops at the depth limit', async ({ tempDir }) => {
    const within = deep(tempDir, NESTED_GIT_DEPTH - 1);
    const beyond = deep(join(tempDir, 'far'), NESTED_GIT_DEPTH);
    await mkdir(join(within, '.git'), { recursive: true });
    await mkdir(join(beyond, '.git'), { recursive: true });

    expect(nestedGit({ roots: [tempDir], warn: () => undefined })).toEqual([
      { path: join(within, '.git'), directory: true },
    ]);
  });

  it('does not follow a symlink out of the mount', async ({ tempDir }) => {
    const mount = join(tempDir, 'mount');
    await mkdir(join(tempDir, 'elsewhere', '.git'), { recursive: true });
    await mkdir(mount);
    await symlink(join(tempDir, 'elsewhere'), join(mount, 'link'));

    expect(nestedGit({ roots: [mount] })).toEqual([]);
  });

  it('skips a root that is missing', async ({ tempDir }) => {
    expect(nestedGit({ roots: [join(tempDir, 'missing')] })).toEqual([]);
  });

  it('scans again on every call, so a clone installed later is masked', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'a', '.git'), { recursive: true });
    nestedGit({ roots: [tempDir] });
    await mkdir(join(tempDir, 'b', '.git'), { recursive: true });

    expect(nestedGit({ roots: [tempDir] })).toEqual([
      { path: join(tempDir, 'a', '.git'), directory: true },
      { path: join(tempDir, 'b', '.git'), directory: true },
    ]);
  });

  it('forgets a clone that was deleted', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'a', '.git'), { recursive: true });
    nestedGit({ roots: [tempDir] });
    await rm(join(tempDir, 'a'), { recursive: true });

    expect(nestedGit({ roots: [tempDir] })).toEqual([]);
  });

  it('masks what a symlinked .git folder points to, as a folder', async ({ tempDir }) => {
    const plugin = join(tempDir, 'plugin');
    const real = join(tempDir, 'store', 'repo.git');
    await mkdir(plugin);
    await mkdir(real, { recursive: true });
    await symlink(real, join(plugin, '.git'));

    expect(nestedGit({ roots: [tempDir] })).toEqual([{ path: real, directory: true }]);
  });

  it('masks what a symlinked .git file points to, as a file', async ({ tempDir }) => {
    const plugin = join(tempDir, 'plugin');
    const real = join(tempDir, 'store', 'gitfile');
    await mkdir(plugin);
    await mkdir(join(tempDir, 'store'));
    await writeFile(real, 'gitdir: /elsewhere\n');
    await symlink(real, join(plugin, '.git'));

    expect(nestedGit({ roots: [tempDir] })).toEqual([{ path: real, directory: false }]);
  });

  it('skips a symlinked .git that is broken or leads out of the roots', async ({ tempDir }) => {
    const mount = join(tempDir, 'mount');
    await mkdir(join(mount, 'a'), { recursive: true });
    await mkdir(join(mount, 'b'));
    await mkdir(join(tempDir, 'outside'));
    await symlink(join(tempDir, 'missing'), join(mount, 'a', '.git'));
    await symlink(join(tempDir, 'outside'), join(mount, 'b', '.git'));

    expect(nestedGit({ roots: [mount] })).toEqual([]);
  });

  it('says once when the depth limit cut the scan short', async ({ tempDir }) => {
    await mkdir(deep(tempDir, NESTED_GIT_DEPTH + 1), { recursive: true });
    const warn = vi.fn();

    nestedGit({ roots: [tempDir], warn });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(deep(tempDir, NESTED_GIT_DEPTH - 1));
  });

  it('stays quiet when the whole tree was scanned', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'a', 'b'), { recursive: true });
    const warn = vi.fn();

    nestedGit({ roots: [tempDir], warn });

    expect(warn).not.toHaveBeenCalled();
  });
});
