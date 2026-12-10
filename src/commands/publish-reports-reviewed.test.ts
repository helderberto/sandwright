import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Mock } from 'vitest';
import type { Exec } from '#/exec';
import { publishReports } from './publish-reports.ts';

const pull = { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'sandwright/9-sort-s1' };
const job = {
  brief: '/p.md',
  branch: pull.branch,
  issue: { number: 9, title: 'Sort' },
  pull: null,
};
const reviewed = { job, outcome: { commits: 1, completed: true, pull } };
const calls = (gh: Mock<Exec>) => gh.mock.calls.map(([args]) => args.join(' '));

describe('publishReports, for a run reviewed on its pull request', () => {
  it('adopts the pull request the review opened, and merges it', async () => {
    const gh = vi.fn<Exec>(async () => '');

    const [report] = await publishReports({
      reports: [reviewed],
      tools: { gh, git: vi.fn(async () => '') },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(report).toMatchObject({ pr: pull.url, merge: 'merged' });
    expect(calls(gh)).toEqual([
      `pr merge ${pull.url} --squash`,
      `api -X DELETE repos/{owner}/{repo}/git/refs/heads/${pull.branch}`,
    ]);
  });

  it('opens no second pull request, and leaves it as the review left it with --no-merge', async () => {
    const gh = vi.fn<Exec>(async () => '');
    const git = vi.fn<Exec>(async () => '');

    const [report] = await publishReports({
      reports: [reviewed],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: false,
    });

    expect(report).toMatchObject({ pr: pull.url });
    expect(gh).not.toHaveBeenCalled();
    expect(git).not.toHaveBeenCalledWith(['push', 'origin', pull.branch]);
  });
});
