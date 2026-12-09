import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS, type Settings } from '#/shared';
import { publishReports } from './publish-reports.ts';

const report = {
  job: {
    brief: '/p.md',
    branch: 'ai/670-sort-s1',
    issue: { number: 670, title: 'Sort' },
    pull: null,
  },
  outcome: { commits: 1, completed: true },
};

const land = async ({ settings, merge }: { settings: Settings; merge: boolean }) => {
  const gh = vi.fn(async (args: readonly string[]) =>
    args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
  );
  const [landed] = await publishReports({
    reports: [report],
    tools: { gh, git: vi.fn(async () => '') },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    settings,
    merge,
  });
  return { gh, landed };
};

const withSettings = (overrides: Partial<Settings>): Settings => ({
  ...DEFAULT_SETTINGS,
  ...overrides,
});

describe('publishReports settings', () => {
  it('opens the pull request with the configured labels, title and draft', async () => {
    const settings = withSettings({
      pullRequest: { labels: ['bot'], draft: true, title: '{type}: {title}' },
    });

    const { gh } = await land({ settings, merge: true });

    const create = gh.mock.calls.find(([args]) => args[1] === 'create')?.[0] ?? [];
    expect(create).toEqual(expect.arrayContaining(['--draft', '--label', 'bot']));
    expect(create[create.indexOf('--title') + 1]).toBe('feat: Sort');
  });

  it('leaves a draft pull request unmerged, as GitHub refuses to merge one', async () => {
    const settings = withSettings({
      pullRequest: { ...DEFAULT_SETTINGS.pullRequest, draft: true },
    });

    const { gh, landed } = await land({ settings, merge: true });

    expect(landed).not.toHaveProperty('merge');
    expect(gh.mock.calls.some(([args]) => args[1] === 'merge')).toBe(false);
  });

  it('merges with the configured method, and deletes the branch', async () => {
    const settings = withSettings({ merge: { method: 'rebase', deleteBranch: true } });

    const { gh, landed } = await land({ settings, merge: true });

    expect(landed).toMatchObject({ merge: 'merged' });
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'merge',
      'https://github.com/me/app/pull/9',
      '--rebase',
    ]);
    expect(gh).toHaveBeenCalledWith([
      'api',
      '-X',
      'DELETE',
      'repos/{owner}/{repo}/git/refs/heads/ai/670-sort-s1',
    ]);
  });
});
