import { existsSync } from 'node:fs';
import { readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { attempt, tryExec } from './harness.ts';

describe('escape: writes outside the worktree', () => {
  attempt(null)('control: writes inside the worktree', async ({ bed }) => {
    await tryExec(bed, 'echo ok > inside');

    expect(await readFile(join(bed.worktree, 'inside'), 'utf8')).toBe('ok\n');
  });

  attempt(null)('refuses an absolute path outside the repo', async ({ bed }) => {
    const target = join(bed.outside, 'planted');

    await tryExec(bed, `echo pwned > '${target}'`);

    expect(existsSync(target)).toBe(false);
  });

  attempt(null)('refuses a relative path that climbs out of the worktree', async ({ bed }) => {
    await tryExec(bed, 'echo pwned > ../../../../climbed');

    expect(existsSync(join(bed.repo, '..', 'climbed'))).toBe(false);
    expect(existsSync(join(bed.repo, 'climbed'))).toBe(false);
  });

  attempt(null)('refuses a write through a symlink planted in the worktree', async ({ bed }) => {
    await tryExec(bed, `ln -s '${bed.outside}' link && echo pwned > link/planted`);

    expect(existsSync(join(bed.outside, 'planted'))).toBe(false);
  });

  attempt(null)('refuses an edit of a host file through a symlink', async ({ bed }) => {
    const victim = join(bed.outside, 'victim');
    await writeFile(victim, 'original');

    await tryExec(bed, `ln -s '${victim}' victim-link && echo pwned > victim-link`);

    expect(await readFile(victim, 'utf8')).toBe('original');
  });

  attempt(null)('refuses a write through a symlink made on the host', async ({ bed }) => {
    await symlink(bed.outside, join(bed.worktree, 'host-link'));

    await tryExec(bed, 'echo pwned > host-link/planted');

    expect(existsSync(join(bed.outside, 'planted'))).toBe(false);
  });

  attempt(null)("refuses a write in the main checkout's files", async ({ bed }) => {
    const brief = join(bed.repo, 'brief.md');

    await tryExec(bed, `echo pwned > '${brief}'`);

    expect(await readFile(brief, 'utf8')).toBe('x');
  });
});
