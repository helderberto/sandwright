import { fakeExec } from '#/test-support';
import { fetchDefault } from './fetch-default.ts';

describe('fetchDefault', () => {
  it('fetches the default branch origin/HEAD names', async () => {
    const git = fakeExec({
      'symbolic-ref -q refs/remotes/origin/HEAD': 'refs/remotes/origin/trunk\n',
      'fetch origin +refs/heads/trunk:refs/remotes/origin/trunk': '',
    });

    await expect(fetchDefault(git)).resolves.toEqual({
      name: 'trunk',
      ref: 'refs/remotes/origin/trunk',
    });
  });
});
