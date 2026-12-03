import { it } from '#/test-support';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { findBriefs } from './find-briefs.ts';

describe('findBriefs', () => {
  it('lists the Markdown briefs in .sandwright/briefs, sorted', async ({ tempDir: repo }) => {
    const dir = join(repo, '.sandwright', 'briefs');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'b.md'), '');
    await writeFile(join(dir, 'a.md'), '');
    await writeFile(join(dir, 'notes.txt'), '');

    await expect(findBriefs(repo)).resolves.toEqual([join(dir, 'a.md'), join(dir, 'b.md')]);
  });

  it('explains what to do when there are none', async ({ tempDir: repo }) => {
    await expect(findBriefs(repo)).rejects.toThrow(
      'No briefs: pass brief files, or add them to .sandwright/briefs/',
    );
  });
});
