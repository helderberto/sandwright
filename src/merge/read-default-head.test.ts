import { fakeExec } from '#/test-support';
import { readDefaultHead } from './read-default-head.ts';

describe('readDefaultHead', () => {
  it('fetches the default branch, then reads its commit on origin', async () => {
    const git = fakeExec({
      'symbolic-ref -q refs/remotes/origin/HEAD': 'refs/remotes/origin/main\n',
      'fetch origin +refs/heads/main:refs/remotes/origin/main': '',
      'rev-parse refs/remotes/origin/main': 'abc123\n',
    });

    await expect(readDefaultHead(git)).resolves.toBe('abc123');
  });
});
