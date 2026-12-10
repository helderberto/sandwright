import { DEFAULT_SETTINGS } from '#/shared';
import { ExecError } from '#/exec';
import { mergeClean } from './merge-clean.ts';

describe('mergeClean', () => {
  it('merges a branch that merges cleanly', async () => {
    const gh = vi.fn(async () => '');
    const git = vi.fn(async () => '');

    const merged = await mergeClean({
      tools: { gh, git },
      branch: 'sandwright/1',
      url: 'https://github.com/me/app/pull/1',
      settings: DEFAULT_SETTINGS.merge,
    });

    expect(merged).toBe('merged');
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'merge',
      'https://github.com/me/app/pull/1',
      '--squash',
    ]);
  });

  it('refuses a branch that conflicts, without asking GitHub', async () => {
    const gh = vi.fn(async () => '');
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'merge-tree') {
        throw new ExecError({ message: 'conflict', stdout: 'abc\nsrc/a.ts\n', exitCode: 1 });
      }
      return '';
    });

    await expect(
      mergeClean({
        tools: { gh, git },
        branch: 'sandwright/1',
        url: 'u',
        settings: DEFAULT_SETTINGS.merge,
      }),
    ).rejects.toThrow('conflicts in src/a.ts');
    expect(gh).not.toHaveBeenCalled();
  });
});
