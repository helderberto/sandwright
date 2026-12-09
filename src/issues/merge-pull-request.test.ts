import type { Settings } from '#/shared';
import { mergePullRequest } from './merge-pull-request.ts';

const URL = 'https://github.com/me/app/pull/9';
const BRANCH = 'sandwright/x-1';
const SQUASH: Settings['merge'] = { method: 'squash', deleteBranch: false };
const DELETE_REF = ['api', '-X', 'DELETE', `repos/{owner}/{repo}/git/refs/heads/${BRANCH}`];

const merge = (gh: Parameters<typeof mergePullRequest>[0]['gh'], settings = SQUASH) =>
  mergePullRequest({ gh, url: URL, branch: BRANCH, settings });

describe('mergePullRequest', () => {
  it('squash-merges the pull request', async () => {
    const gh = vi.fn(async () => '');

    await expect(merge(gh)).resolves.toBe('merged');
    expect(gh).toHaveBeenCalledWith(['pr', 'merge', URL, '--squash']);
  });

  it.each(['merge', 'rebase'] as const)('merges by %s when the setting says so', async (method) => {
    const gh = vi.fn(async () => '');

    await merge(gh, { method, deleteBranch: false });

    expect(gh).toHaveBeenCalledWith(['pr', 'merge', URL, `--${method}`]);
  });

  it('deletes the remote branch after it merges', async () => {
    const gh = vi.fn(async () => '');

    await merge(gh, { method: 'squash', deleteBranch: true });

    expect(gh).toHaveBeenLastCalledWith(DELETE_REF);
  });

  it('keeps the branch when deleteBranch is off', async () => {
    const gh = vi.fn(async () => '');

    await merge(gh);

    expect(gh).not.toHaveBeenCalledWith(DELETE_REF);
  });

  it('still reports the merge when the branch is already gone', async () => {
    const gh = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'api') {
        throw new Error('Reference does not exist');
      }
      return '';
    });

    await expect(merge(gh, { method: 'squash', deleteBranch: true })).resolves.toBe('merged');
  });

  it('turns on auto-merge when branch protection holds the merge back', async () => {
    const gh = vi.fn(async (args: readonly string[]) => {
      if (!args.includes('--auto')) {
        throw new Error('gh pr merge failed: base branch policy prohibits the merge');
      }
      return '';
    });

    await expect(merge(gh)).resolves.toBe('auto-merge on');
    expect(gh).toHaveBeenLastCalledWith(['pr', 'merge', URL, '--squash', '--auto']);
  });

  it('asks auto-merge to delete the branch, as it merges later', async () => {
    const gh = vi.fn(async (args: readonly string[]) => {
      if (!args.includes('--auto')) {
        throw new Error('policy prohibits');
      }
      return '';
    });

    await merge(gh, { method: 'rebase', deleteBranch: true });

    expect(gh).toHaveBeenLastCalledWith([
      'pr',
      'merge',
      URL,
      '--rebase',
      '--auto',
      '--delete-branch',
    ]);
  });

  it('says why when neither works, leaving the pull request open', async () => {
    const gh = vi.fn(async (args: readonly string[]) => {
      throw new Error(args.includes('--auto') ? 'auto-merge is not allowed' : 'policy prohibits');
    });

    await expect(merge(gh)).rejects.toThrow(
      'policy prohibits, and auto-merge failed: auto-merge is not allowed',
    );
  });
});
