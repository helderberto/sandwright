import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { oversizedChunks } from './oversized-chunks.ts';

const LIMIT = 400_000;

const seed = async ({ dir, files }: { dir: string; files: Record<string, number> }) => {
  await mkdir(join(dir, 'assets'), { recursive: true });
  await Promise.all(
    Object.entries(files).map(async ([name, size]) =>
      writeFile(join(dir, 'assets', name), 'x'.repeat(size)),
    ),
  );
};

describe('oversizedChunks', () => {
  it('names a JS chunk over the limit, with its size', async ({ tempDir }) => {
    await seed({ dir: tempDir, files: { 'index-a.js': LIMIT + 1, 'settings-b.js': 10 } });

    expect(await oversizedChunks({ dist: tempDir, limit: LIMIT })).toEqual([
      { file: 'index-a.js', size: LIMIT + 1 },
    ]);
  });

  it('passes chunks at the limit, and ignores other files', async ({ tempDir }) => {
    await seed({ dir: tempDir, files: { 'index-a.js': LIMIT, 'font.woff2': LIMIT * 2 } });

    expect(await oversizedChunks({ dist: tempDir, limit: LIMIT })).toEqual([]);
  });
});
