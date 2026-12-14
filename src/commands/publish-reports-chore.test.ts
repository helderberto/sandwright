import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { publishReports } from './publish-reports.ts';

const report = {
  job: {
    brief: '/repo/chores/deps.md',
    branch: 'sandwright/deps-s1',
    issue: null,
    chore: 'deps',
    pull: null,
  },
  outcome: { commits: 1, completed: true },
};

const land = async ({ merge }: { merge: boolean }) => {
  const gh = vi.fn(async (args: readonly string[]) =>
    args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
  );
  const [landed] = await publishReports({
    reports: [report],
    tools: { gh, git: vi.fn(async () => '') },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
    merge,
  });
  return { gh, landed };
};

describe('publishReports, a chore run', () => {
  it('opens a labelled pull request instead of merging into the checked-out branch', async () => {
    const { gh, landed } = await land({ merge: false });

    const create = gh.mock.calls.find(([args]) => args[1] === 'create')?.[0] ?? [];
    expect(create).toEqual(expect.arrayContaining(['--label', 'chore', '--draft']));
    expect(landed).toMatchObject({ pr: 'https://github.com/me/app/pull/9' });
    expect(landed).not.toHaveProperty('merge');
  });

  it('merges the pull request when runs merge, like an issue run', async () => {
    const { gh, landed } = await land({ merge: true });

    expect(gh.mock.calls.some(([args]) => args[1] === 'merge')).toBe(true);
    expect(landed).toMatchObject({ merge: 'merged' });
  });

  it('opens a ready pull request and does not merge it when the risk tiers hold it', async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'symbolic-ref') {
        return 'refs/remotes/origin/main\n';
      }
      if (args[0] === 'ls-tree') {
        return '100644 blob abc\t.sandwright/policy.json\n';
      }
      if (args[0] === 'show') {
        return '{"paths":{"package.json":"review"}}';
      }
      return args[0] === 'diff' ? 'package.json\n' : '';
    });

    const [landed] = await publishReports({
      reports: [report],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    const create = gh.mock.calls.find(([args]) => args[1] === 'create')?.[0] ?? [];
    expect(create).not.toContain('--draft');
    expect(gh.mock.calls.some(([args]) => args[1] === 'merge')).toBe(false);
    expect(landed?.merge).toBeInstanceOf(Error);
  });
});
