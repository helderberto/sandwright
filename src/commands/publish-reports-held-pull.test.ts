import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { publishReports } from './publish-reports.ts';

const sort = { number: 670, title: 'Sort' };
const PR = 'https://github.com/me/app/pull/9';
const pulled = { number: 9, url: PR, branch: 'sandwright/670-s1' };
const outcome = { commits: 1, completed: true, needsYou: ['Run it on a Mac'] };

const fakes = (changed: string) => {
  const git = vi.fn(async (args: readonly string[]) => {
    const key = args.join(' ');
    if (key === 'symbolic-ref -q refs/remotes/origin/HEAD') {
      return 'refs/remotes/origin/main\n';
    }
    if (key.includes('refs/remotes/origin/main...')) {
      return changed;
    }
    return args[0] === 'rev-list' ? '0\n' : '';
  });
  const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');
  return { git, gh };
};

const land = async ({
  changed,
  pull = null,
  reviewed,
}: {
  changed: string;
  pull?: typeof pulled | null;
  reviewed?: typeof pulled;
}) => {
  const { git, gh } = fakes(changed);
  const [report] = await publishReports({
    reports: [
      {
        job: { brief: '/p.md', branch: pulled.branch, issue: sort, pull },
        outcome: { ...outcome, ...(reviewed === undefined ? {} : { pull: reviewed }) },
      },
    ],
    tools: { gh, git },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    merge: true,
    settings: DEFAULT_SETTINGS,
    holdPaths: ['src/auth'],
  });
  return { report, gh };
};

describe('publishReports, a held run whose pull request already exists', () => {
  it('turns the pull request the review opened into a draft, and says why', async () => {
    const { report, gh } = await land({ changed: 'src/auth/login.ts\n', reviewed: pulled });

    expect(report).toMatchObject({ pr: PR });
    expect(report?.merge).toBeUndefined();
    expect(gh).toHaveBeenCalledWith(['pr', 'ready', PR, '--undo']);
    const comment = gh.mock.calls.map(([args]) => args).find((args) => args[1] === 'comment');
    expect(comment?.[comment.indexOf('--body') + 1]).toMatch(
      /holdPaths[\s\S]*- \[ \] Run it on a Mac/,
    );
  });

  it('turns an adopted pull request into a draft too', async () => {
    const { gh } = await land({ changed: 'src/auth/login.ts\n', pull: pulled });

    expect(gh).toHaveBeenCalledWith(['pr', 'ready', PR, '--undo']);
  });

  it('leaves the pull request alone when it touches no held path', async () => {
    const { gh } = await land({ changed: 'src/sort.ts\n', reviewed: pulled });

    expect(gh).not.toHaveBeenCalledWith(['pr', 'ready', PR, '--undo']);
  });

  it('reports why the pull request could not become a draft', async () => {
    const { git, gh } = fakes('src/auth/login.ts\n');
    gh.mockRejectedValue(new Error('no access'));

    const [report] = await publishReports({
      reports: [
        {
          job: { brief: '/p.md', branch: pulled.branch, issue: sort, pull: null },
          outcome: { ...outcome, pull: pulled },
        },
      ],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      merge: true,
      settings: DEFAULT_SETTINGS,
      holdPaths: ['src/auth'],
    });

    expect(report?.pr).toBeInstanceOf(Error);
  });
});
