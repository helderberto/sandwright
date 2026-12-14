import { mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { stageFiles } from './stage-files.ts';

const setup = async (tempDir: string) => {
  const heads = join(tempDir, 'refs', 'heads', 'sandwright');
  await mkdir(heads, { recursive: true });
  await writeFile(join(heads, 'mine'), 'aaa\n');
  await writeFile(join(heads, 'sibling'), 'bbb\n');
  return { heads, mine: join(heads, 'mine'), root: join(tempDir, 'stage') };
};

describe('stageFiles', () => {
  it('stages a ref folder that git pruned after the worktree opened', async ({ tempDir }) => {
    const { heads, mine, root } = await setup(tempDir);
    await rm(heads, { recursive: true });

    const { binds, finish } = await stageFiles({ files: [mine], root });

    expect(await readdir(binds[0]?.dir ?? '')).toEqual([]);
    await finish();
    expect(await readdir(heads)).toEqual([]);
  });

  it('shows a copy of the folder, so siblings stay readable', async ({ tempDir }) => {
    const { mine, root } = await setup(tempDir);

    const { binds, finish } = await stageFiles({ files: [mine], root });

    expect(binds).toHaveLength(1);
    expect(await readFile(join(binds[0]?.dir ?? '', 'sibling'), 'utf8')).toBe('bbb\n');
    await finish();
  });

  it('copies back the own file only, and drops what the run did to a sibling', async ({
    tempDir,
  }) => {
    const { heads, mine, root } = await setup(tempDir);
    const { binds, finish } = await stageFiles({ files: [mine], root });
    const dir = binds[0]?.dir ?? '';

    await writeFile(join(dir, 'mine'), 'ccc\n');
    await writeFile(join(dir, 'sibling'), 'evil\n');
    await writeFile(join(dir, 'planted'), 'evil\n');
    await finish();

    expect(await readFile(mine, 'utf8')).toBe('ccc\n');
    expect(await readFile(join(heads, 'sibling'), 'utf8')).toBe('bbb\n');
    expect(await readdir(heads)).toEqual(['mine', 'sibling']);
  });

  it('creates an own file the run made new', async ({ tempDir }) => {
    const { heads, root } = await setup(tempDir);
    const fresh = join(heads, 'fresh');
    const { binds, finish } = await stageFiles({ files: [fresh], root });

    await writeFile(join(binds[0]?.dir ?? '', 'fresh'), 'ddd\n');
    await finish();

    expect(await readFile(fresh, 'utf8')).toBe('ddd\n');
  });

  it("copies back when git removed the file's folder meanwhile", async ({ tempDir }) => {
    const { heads, mine, root } = await setup(tempDir);
    const { binds, finish } = await stageFiles({ files: [mine], root });
    await writeFile(join(binds[0]?.dir ?? '', 'mine'), 'eee\n');

    await rm(heads, { recursive: true });
    await finish();

    expect(await readFile(mine, 'utf8')).toBe('eee\n');
  });

  it('refuses to copy back an own file that became a symlink', async ({ tempDir }) => {
    const { mine, root } = await setup(tempDir);
    const secret = join(tempDir, 'secret');
    await writeFile(secret, 'token');
    const { binds, finish } = await stageFiles({ files: [mine], root });
    const dir = binds[0]?.dir ?? '';

    await rm(join(dir, 'mine'));
    await symlink(secret, join(dir, 'mine'));
    await finish();

    expect(await readFile(mine, 'utf8')).toBe('aaa\n');
  });

  it('leaves no stage behind', async ({ tempDir }) => {
    const { mine, root } = await setup(tempDir);
    const { finish } = await stageFiles({ files: [mine], root });

    await finish();

    await expect(readdir(root)).rejects.toThrow(/ENOENT/);
  });
});
