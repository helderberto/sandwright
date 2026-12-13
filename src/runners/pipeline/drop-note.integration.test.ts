import { gitEnv, it } from '#/test-support';
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { HANDOFF_NOTE } from '#/shared';
import { DROP_NOTE_COMMAND } from './drop-note.ts';

const run = promisify(execFile);

const git = (dir: string, ...args: string[]) =>
  run('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args]).then(({ stdout }) =>
    stdout.trim(),
  );

const sh = (dir: string, command: string) =>
  run('sh', ['-c', command], {
    cwd: dir,
    env: {
      ...gitEnv(),
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    },
  });

// A default branch, and a run's branch that commits its work with the note.
const repoWithNote = async (dir: string) => {
  await git(dir, 'init', '-q', '-b', 'main');
  await writeFile(join(dir, 'README.md'), '# App\n');
  await git(dir, 'add', '.');
  await git(dir, 'commit', '-qm', 'init');
  await git(dir, 'checkout', '-qb', 'sandwright/fix');
  await mkdir(join(dir, '.sandwright'));
  await writeFile(join(dir, HANDOFF_NOTE), '## Done\n\nThe fix.\n');
  await writeFile(join(dir, 'fix.ts'), 'export const fix = 1;\n');
  await git(dir, 'add', '.');
  await git(dir, 'commit', '-qm', 'feat: fix');
};

describe('DROP_NOTE_COMMAND', () => {
  it('commits the note away, so a merge into the default branch never has it', async ({
    tempDir,
  }) => {
    await repoWithNote(tempDir);

    await sh(tempDir, DROP_NOTE_COMMAND);
    await git(tempDir, 'checkout', '-q', 'main');
    await git(tempDir, 'merge', '-q', '--no-ff', '--no-edit', 'sandwright/fix');

    await expect(git(tempDir, 'ls-files')).resolves.toBe('README.md\nfix.ts');
    await expect(git(tempDir, 'diff', '--name-only', 'HEAD~1', 'HEAD')).resolves.toBe('fix.ts');
  });

  it('does nothing on a branch without the note', async ({ tempDir }) => {
    await repoWithNote(tempDir);
    await sh(tempDir, DROP_NOTE_COMMAND);
    const head = await git(tempDir, 'rev-parse', 'HEAD');

    await sh(tempDir, DROP_NOTE_COMMAND);

    await expect(git(tempDir, 'rev-parse', 'HEAD')).resolves.toBe(head);
  });

  it('finishes a cherry-pick in progress, keeping its resolved work, then drops the note', async ({
    tempDir,
  }) => {
    await repoWithNote(tempDir);
    await git(tempDir, 'checkout', '-q', 'main');
    await git(tempDir, 'checkout', '-qb', 'other');
    await writeFile(join(tempDir, 'README.md'), '# App\nfrom other\n');
    await git(tempDir, 'commit', '-qam', 'feat: other');
    await git(tempDir, 'checkout', '-q', 'sandwright/fix');
    await writeFile(join(tempDir, 'README.md'), '# App\nfrom fix\n');
    await git(tempDir, 'commit', '-qam', 'docs: fix readme');
    await git(tempDir, 'cherry-pick', 'other').catch(() => undefined);
    await writeFile(join(tempDir, 'README.md'), '# App\nresolved\n');
    await git(tempDir, 'add', 'README.md');

    await sh(tempDir, DROP_NOTE_COMMAND);

    await expect(git(tempDir, 'ls-files')).resolves.toBe('README.md\nfix.ts');
    await expect(git(tempDir, 'show', 'HEAD~1:README.md')).resolves.toBe('# App\nresolved');
    await expect(git(tempDir, 'log', '-1', '--format=%s', 'HEAD~1')).resolves.toBe('feat: other');
    await expect(git(tempDir, 'status', '--porcelain')).resolves.toBe('');
  });
});
