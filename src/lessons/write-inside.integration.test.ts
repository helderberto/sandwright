import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { writeInside } from './write-inside.ts';

describe('writeInside', () => {
  it('writes a file under the root', async ({ tempDir }) => {
    await writeInside({ root: tempDir, file: 'AGENTS.md', text: 'hi' });

    expect(await readFile(join(tempDir, 'AGENTS.md'), 'utf8')).toBe('hi');
  });

  it('refuses a file that is a symlink', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'real.md'), 'x');
    await symlink('real.md', join(tempDir, 'AGENTS.md'));

    await expect(writeInside({ root: tempDir, file: 'AGENTS.md', text: 'hi' })).rejects.toThrow(
      'outside',
    );
    expect(await readFile(join(tempDir, 'real.md'), 'utf8')).toBe('x');
  });

  it('refuses a path that leaves the root, by dots or by a linked folder', async ({ tempDir }) => {
    const root = join(tempDir, 'root');
    const other = join(tempDir, 'other');
    await mkdir(root);
    await mkdir(other);
    await symlink(other, join(root, 'docs'));

    await expect(writeInside({ root, file: '../x.md', text: 'hi' })).rejects.toThrow('outside');
    await expect(writeInside({ root, file: 'docs/x.md', text: 'hi' })).rejects.toThrow('outside');
  });
});
