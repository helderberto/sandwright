import { it } from '#/test-support';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { writePrivateFile } from './write-private-file.ts';

describe('writePrivateFile', () => {
  it('replaces the file with mode 600 and leaves no temp file', async ({ tempDir: dir }) => {
    const path = join(dir, 'auth.json');
    await writeFile(path, 'old', { mode: 0o644 });

    await writePrivateFile({ path, content: 'new' });

    expect(await readFile(path, 'utf8')).toBe('new');
    expect(((await stat(path)).mode & 0o777).toString(8)).toBe('600');
    expect(await readdir(dir)).toEqual(['auth.json']);
  });

  it('leaves no temp file when the rename fails', async ({ tempDir: dir }) => {
    const path = join(dir, 'auth.json');
    await mkdir(path);

    await expect(writePrivateFile({ path, content: 'new' })).rejects.toThrow();

    expect(await readdir(dir)).toEqual(['auth.json']);
  });
});
