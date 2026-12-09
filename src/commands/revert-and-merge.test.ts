import type { Exec } from '#/exec';
import { revertAndMerge } from './revert-and-merge.ts';

const URL = 'https://github.com/me/app/pull/20';

describe('revertAndMerge', () => {
  it("merges the revert with the project's method and deletes its branch", async () => {
    const gh = vi.fn<Exec>(async () => '');
    const revert = vi.fn(async () => ({ ok: true as const, message: 'm', url: URL }));

    const url = await revertAndMerge({
      runId: 'r1',
      tools: { gh, revert, settings: { method: 'rebase', deleteBranch: true } },
    });

    expect(url).toBe(URL);
    expect(gh).toHaveBeenCalledWith(['pr', 'merge', URL, '--rebase']);
    expect(gh.mock.calls.some(([args]) => args.join(' ').endsWith('heads/revert/r1'))).toBe(true);
  });

  it('throws the reason a revert was not opened', async () => {
    const gh = vi.fn(async () => '');
    const revert = vi.fn(async () => ({ ok: false as const, reason: 'nope' }));

    await expect(
      revertAndMerge({
        runId: 'r1',
        tools: { gh, revert, settings: { method: 'squash', deleteBranch: true } },
      }),
    ).rejects.toThrow('nope');
    expect(gh).not.toHaveBeenCalled();
  });
});
