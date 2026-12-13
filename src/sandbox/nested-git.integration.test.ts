import { mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { nestedGit, NESTED_GIT_DEPTH, type NestedGit } from './nested-git.ts';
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

    expect(nestedGit({ roots: [tempDir] })).toEqual([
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

  it('scans each root once and reuses the answer', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'a', '.git'), { recursive: true });
    const cache = new Map<string, readonly NestedGit[]>();
    nestedGit({ roots: [tempDir], cache });
    await mkdir(join(tempDir, 'b', '.git'), { recursive: true });

    expect(nestedGit({ roots: [tempDir], cache })).toEqual([
      { path: join(tempDir, 'a', '.git'), directory: true },
    ]);
  });
});
