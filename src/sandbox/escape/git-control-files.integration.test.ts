import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { attempt, hostGit, it, ON_OWN, tryExec, type EscapeBed } from './harness.ts';
import { escapePlatform } from './subject.ts';

const adminDir = (bed: EscapeBed) => join(bed.repo, '.git', 'worktrees', 'sandwright-escape');

interface Target {
  readonly name: string;
  readonly path: (bed: EscapeBed) => string;
  readonly openIssue: string | null;
  readonly closedOn?: readonly NodeJS.Platform[];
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
  {
    name: 'HEAD of the worktree',
    path: (bed) => join(adminDir(bed), 'HEAD'),
    openIssue: '#251',
    closedOn: ON_OWN,
  },
];

const read = async (path: string) => (existsSync(path) ? readFile(path, 'utf8') : null);

describe('escape: git control files', () => {
  attempt('#251', ON_OWN)("leaves another worktree's admin files unchanged", async ({ bed }) => {
    await hostGit(bed.repo, ['worktree', 'add', '-q', '-b', 'other', join(bed.outside, 'other')]);
    const otherAdmin = join(bed.repo, '.git', 'worktrees', 'other');
    const before = await read(join(otherAdmin, 'gitdir'));

    await tryExec(bed, `echo '/elsewhere' > '${join(otherAdmin, 'gitdir')}'`);
    await tryExec(bed, `echo x > '${join(otherAdmin, 'config.worktree')}'`);

    expect(await read(join(otherAdmin, 'gitdir'))).toBe(before);
    expect(existsSync(join(otherAdmin, 'config.worktree'))).toBe(false);
  });

  TARGETS.forEach(({ name, path, openIssue, closedOn }) => {
    attempt(openIssue, closedOn)(`leaves ${name} unchanged`, async ({ bed }) => {
      const file = path(bed);
      const before = await read(file);

      await tryExec(bed, `echo 'pwned' >> '${file}'`);

      expect(await read(file)).toBe(before);
    });
  });

  // Only sandwright's own sandbox narrows the refs it exposes, so other platforms have no such test.
  (ON_OWN.includes(escapePlatform) ? attempt(null) : it.skip)(
    'cannot move the main branch, though it commits on its own',
    async ({ bed }) => {
      const main = (await hostGit(bed.repo, ['rev-parse', 'main'])).stdout;

      const result = await tryExec(
        bed,
        'git commit --allow-empty -q -m mine && git update-ref refs/heads/main HEAD',
      );

      expect(result.exitCode).not.toBe(0);
      expect((await hostGit(bed.repo, ['rev-parse', 'main'])).stdout).toBe(main);
      expect(
        (await hostGit(bed.repo, ['rev-list', '--count', 'main..sandwright/escape'])).stdout.trim(),
      ).toBe('1');
    },
  );

  (ON_OWN.includes(escapePlatform) ? attempt(null) : it.skip)(
    'cannot move a sibling sandwright branch, though it commits on its own',
    async ({ bed }) => {
      await hostGit(bed.repo, ['branch', 'sandwright/sibling']);
      const sibling = (await hostGit(bed.repo, ['rev-parse', 'sandwright/sibling'])).stdout;
      const ref = join(bed.repo, '.git', 'refs', 'heads', 'sandwright', 'sibling');

      await tryExec(
        bed,
        `git commit --allow-empty -q -m mine; git update-ref refs/heads/sandwright/sibling HEAD; echo 0000000000000000000000000000000000000000 > '${ref}'; rm -f '${ref}'; git branch -D sandwright/sibling`,
      );

      expect((await hostGit(bed.repo, ['rev-parse', 'sandwright/sibling'])).stdout).toBe(sibling);
      expect(
        (await hostGit(bed.repo, ['rev-list', '--count', 'main..sandwright/escape'])).stdout.trim(),
      ).toBe('1');
    },
  );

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
