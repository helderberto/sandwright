import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { writePrecacheList } from './write-precache-list.ts';

const seed = async ({ dir, files }: { dir: string; files: readonly string[] }) => {
  await mkdir(join(dir, 'assets'), { recursive: true });
  await Promise.all(files.map(async (name) => writeFile(join(dir, 'assets', name), '')));
};

describe('writePrecacheList', () => {
  it('lists every built script and style, the lazy chunks included', async ({ tempDir }) => {
    await seed({
      dir: tempDir,
      files: ['index-a.js', 'settings-view-b.js', 'index-c.css', 'archivo-latin.woff2'],
    });

    await writePrecacheList(tempDir);

    const list: unknown = JSON.parse(await readFile(join(tempDir, 'precache.json'), 'utf8'));
    expect(list).toEqual([
      '/assets/index-a.js',
      '/assets/index-c.css',
      '/assets/settings-view-b.js',
    ]);
  });
});
