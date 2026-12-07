import { mkdir, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { installStamp } from './install-stamp.ts';

const setup = async (tempDir: string) => {
  const paths = { packagePath: join(tempDir, 'package.json'), distDir: join(tempDir, 'dist') };
  await writeFile(paths.packagePath, JSON.stringify({ version: '1.0.0' }));
  return paths;
};

describe('installStamp', () => {
  it('changes with the installed version', async ({ tempDir }) => {
    const paths = await setup(tempDir);
    const before = await installStamp(paths);

    await writeFile(paths.packagePath, JSON.stringify({ version: '1.1.0' }));

    expect(await installStamp(paths)).not.toBe(before);
  });

  it('changes when the page is built again', async ({ tempDir }) => {
    const paths = await setup(tempDir);
    await mkdir(paths.distDir);
    const index = join(paths.distDir, 'index.html');
    await writeFile(index, '<div></div>');
    await utimes(index, 1, 1);
    const before = await installStamp(paths);

    await utimes(index, 2, 2);

    expect(await installStamp(paths)).not.toBe(before);
  });

  it('stays the same when nothing changed, page built or not', async ({ tempDir }) => {
    const paths = await setup(tempDir);

    expect(await installStamp(paths)).toBe(await installStamp(paths));
  });
});
