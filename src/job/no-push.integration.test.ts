import { gitEnv, it } from '#/test-support';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { NO_PUSH_GIT_ENV } from './constants.ts';

const git = (cwd: string, args: readonly string[]) =>
  promisify(execFile)('git', [...args], {
    cwd,
    env: {
      ...gitEnv(),
      ...NO_PUSH_GIT_ENV,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    },
  });

describe('NO_PUSH_GIT_ENV', () => {
  it('makes every push fail, to a named remote or a URL, while fetch still works', async ({
    tempDir,
  }) => {
    const remote = join(tempDir, 'remote.git');
    const work = join(tempDir, 'work');
    await git(tempDir, ['init', '-q', '--bare', remote]);
    await git(tempDir, ['init', '-q', work]);
    await git(work, ['commit', '-q', '--allow-empty', '-m', 'x']);
    await git(work, ['remote', 'add', 'origin', remote]);

    await expect(git(work, ['push', 'origin', 'HEAD'])).rejects.toThrow();
    await expect(git(work, ['push', remote, 'HEAD'])).rejects.toThrow();
    await expect(git(work, ['fetch', 'origin'])).resolves.toBeDefined();
  });
});
