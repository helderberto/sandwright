import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { publishChore } from './publish-chore.ts';

const run = {
  branch: 'sandwright/lint-sweep-s1',
  chore: 'lint-sweep',
  secrets: [],
  labels: DEFAULT_LABEL_NAMES,
  pullRequest: DEFAULT_SETTINGS.pullRequest,
  draft: false,
  reviews: [],
};

const tools = () => {
  const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9\n');
  return { gh, git: vi.fn<Exec>(async () => '') };
};

describe('publishChore', () => {
  it('pushes the branch and opens a pull request labelled chore, with no issue to close', async () => {
    const { gh, git } = tools();

    const url = await publishChore({ tools: { gh, git }, run });

    expect(url).toBe('https://github.com/me/app/pull/9');
    expect(git).toHaveBeenCalledWith(['push', 'origin', 'sandwright/lint-sweep-s1']);
    expect(gh).toHaveBeenCalledTimes(1);
    expect(gh.mock.calls[0]?.[0]).toEqual([
      'pr',
      'create',
      '--label',
      'chore',
      '--head',
      'sandwright/lint-sweep-s1',
      '--title',
      'chore: lint-sweep',
      '--body',
      'Built by sandwright.',
    ]);
  });

  it("uses the repo's name for the label, keeps the configured ones, and drafts when asked", async () => {
    const { gh, git } = tools();

    await publishChore({
      tools: { gh, git },
      run: {
        ...run,
        draft: true,
        labels: { ...DEFAULT_LABEL_NAMES, chore: 'housekeeping' },
        pullRequest: { ...DEFAULT_SETTINGS.pullRequest, labels: ['bot'] },
      },
    });

    const args = gh.mock.calls[0]?.[0] ?? [];
    expect(args).toContain('--draft');
    expect(args.join(' ')).toContain('--label bot --label housekeeping');
  });
});
