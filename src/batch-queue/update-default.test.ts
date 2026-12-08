import { fakeExec } from '#/test-support';
import { updateDefault } from './update-default.ts';

const FETCH = 'fetch origin +refs/heads/main:refs/remotes/origin/main';
const ORIGIN_HEAD = 'symbolic-ref -q refs/remotes/origin/HEAD';

describe('updateDefault', () => {
  it('fetches the default branch and fast-forwards it when checked out', async () => {
    const git = fakeExec({
      [ORIGIN_HEAD]: 'refs/remotes/origin/main',
      [FETCH]: '',
      'branch --show-current': 'main',
      'merge --ff-only refs/remotes/origin/main': '',
    });

    await updateDefault(git);

    expect(git).toHaveBeenCalledWith(['merge', '--ff-only', 'refs/remotes/origin/main']);
  });

  it('only fetches when another branch is checked out', async () => {
    const git = fakeExec({
      [ORIGIN_HEAD]: 'refs/remotes/origin/main',
      [FETCH]: '',
      'branch --show-current': 'feature',
    });

    await updateDefault(git);

    expect(git).toHaveBeenCalledWith(FETCH.split(' '));
    expect(git).not.toHaveBeenCalledWith(expect.arrayContaining(['merge']));
  });
});
