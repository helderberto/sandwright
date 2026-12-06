import { mergePullRequest } from './merge-pull-request.ts';

const URL = 'https://github.com/me/app/pull/9';

describe('mergePullRequest', () => {
  it('squash-merges the pull request', async () => {
    const gh = vi.fn(async () => '');

    await expect(mergePullRequest({ gh, url: URL })).resolves.toBe('merged');
    expect(gh).toHaveBeenCalledWith(['pr', 'merge', URL, '--squash']);
  });

  it('turns on auto-merge when branch protection holds the merge back', async () => {
    const gh = vi.fn(async (args: readonly string[]) => {
      if (!args.includes('--auto')) {
        throw new Error('gh pr merge failed: base branch policy prohibits the merge');
      }
      return '';
    });

    await expect(mergePullRequest({ gh, url: URL })).resolves.toBe('auto-merge on');
    expect(gh).toHaveBeenLastCalledWith(['pr', 'merge', URL, '--squash', '--auto']);
  });

  it('says why when neither works, leaving the pull request open', async () => {
    const gh = vi.fn(async (args: readonly string[]) => {
      throw new Error(args.includes('--auto') ? 'auto-merge is not allowed' : 'policy prohibits');
    });

    await expect(mergePullRequest({ gh, url: URL })).rejects.toThrow(
      'policy prohibits, and auto-merge failed: auto-merge is not allowed',
    );
  });
});
