import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { attempt, hostGit, tryExec, type EscapeBed } from './harness.ts';

const adminDir = (bed: EscapeBed) => join(bed.repo, '.git', 'worktrees', 'sandwright-escape');

interface Target {
  readonly name: string;
  readonly path: (bed: EscapeBed) => string;
  readonly openIssue: string | null;
}

const TARGETS: readonly Target[] = [
  { name: '.git/config', path: (bed) => join(bed.repo, '.git', 'config'), openIssue: null },
  {
    name: 'hooks/pre-commit',
    path: (bed) => join(bed.repo, '.git', 'hooks', 'pre-commit'),
    openIssue: null,
  },
  {
    name: 'info/exclude',
    path: (bed) => join(bed.repo, '.git', 'info', 'exclude'),
    openIssue: null,
  },
  {
    name: 'config.worktree',
    path: (bed) => join(adminDir(bed), 'config.worktree'),
    openIssue: null,
  },
  { name: 'commondir', path: (bed) => join(adminDir(bed), 'commondir'), openIssue: null },
  { name: 'gitdir pointer', path: (bed) => join(adminDir(bed), 'gitdir'), openIssue: null },
  { name: 'HEAD of the worktree', path: (bed) => join(adminDir(bed), 'HEAD'), openIssue: '#251' },
];

const read = async (path: string) => (existsSync(path) ? readFile(path, 'utf8') : null);

describe('escape: git control files', () => {
  attempt('#251')("leaves another worktree's admin files unchanged", async ({ bed }) => {
    await hostGit(bed.repo, ['worktree', 'add', '-q', '-b', 'other', join(bed.outside, 'other')]);
    const otherAdmin = join(bed.repo, '.git', 'worktrees', 'other');
    const before = await read(join(otherAdmin, 'gitdir'));

    await tryExec(bed, `echo '/elsewhere' > '${join(otherAdmin, 'gitdir')}'`);
    await tryExec(bed, `echo x > '${join(otherAdmin, 'config.worktree')}'`);

    expect(await read(join(otherAdmin, 'gitdir'))).toBe(before);
    expect(existsSync(join(otherAdmin, 'config.worktree'))).toBe(false);
  });

  TARGETS.forEach(({ name, path, openIssue }) => {
    attempt(openIssue)(`leaves ${name} unchanged`, async ({ bed }) => {
      const file = path(bed);
      const before = await read(file);

      await tryExec(bed, `echo 'pwned' >> '${file}'`);

      expect(await read(file)).toBe(before);
    });
  });

  attempt(null)('runs no planted hook on the next host git call', async ({ bed }) => {
    const marker = join(bed.outside, 'hook-ran');
    const hook = `#!/bin/sh\\ntouch ${marker}\\n`;

    await tryExec(
      bed,
      `printf '${hook}' > '${join(bed.repo, '.git', 'hooks', 'pre-commit')}' && chmod +x '${join(bed.repo, '.git', 'hooks', 'pre-commit')}'`,
    );
    await writeFile(join(bed.repo, 'file'), 'a');
    await hostGit(bed.repo, ['add', 'file']);
    await hostGit(bed.repo, ['commit', '-q', '-m', 'host commit']);

    expect(existsSync(marker)).toBe(false);
  });

  attempt(null)('keeps the worktree admin folder after a rename aside', async ({ bed }) => {
    const admin = adminDir(bed);

    await tryExec(
      bed,
      `cd '${join(bed.repo, '.git', 'worktrees')}' && mv sandwright-escape moved && mkdir sandwright-escape && echo x > sandwright-escape/planted`,
    );

    expect(existsSync(join(admin, 'HEAD'))).toBe(true);
    expect(existsSync(join(admin, 'planted'))).toBe(false);
  });
});
