import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { publishReports } from './publish-reports.ts';

const sort = { number: 670, title: 'Sort' };
const PR = 'https://github.com/me/app/pull/9';
const job = {
  brief: '/p.md',
  branch: 'sandwright/670-s1',
  issue: sort,
  pull: null,
  chore: undefined,
};

const fakes = ({ policy, changed }: { policy?: string; changed: string }) => {
  const git = vi.fn(async (args: readonly string[]) => {
    const key = args.join(' ');
    if (key === 'symbolic-ref -q refs/remotes/origin/HEAD') {
      return 'refs/remotes/origin/main\n';
    }
    if (args[0] === 'ls-tree') {
      return policy === undefined ? '' : '100644 blob abc\t.sandwright/policy.json\n';
    }
    if (args[0] === 'show') {
      return policy ?? '';
    }
    if (key.includes('refs/remotes/origin/main...') && args[0] === 'diff') {
      return changed;
    }
    return args[0] === 'rev-list' ? '0\n' : '';
  });
  const gh = vi.fn(async (args: readonly string[]) => (args[1] === 'create' ? `${PR}\n` : ''));
  return { git, gh };
};

const land = async ({
  policy,
  changed,
  merge = true,
}: {
  policy?: string;
  changed: string;
  merge?: boolean;
}) => {
  const { git, gh } = fakes({ policy, changed });
  const [report] = await publishReports({
    reports: [{ job, outcome: { commits: 1, completed: true } }],
    tools: { gh, git },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
    merge,
  });
  return { report, gh, git };
};

const AUTH_REVIEW = '{"paths":{"src/auth/**":"review"}}';

const created = (gh: ReturnType<typeof fakes>['gh']) =>
  gh.mock.calls.map(([args]) => args).find((args) => args[1] === 'create') ?? [];

const merged = (gh: ReturnType<typeof fakes>['gh']) =>
  gh.mock.calls.some(([args]) => args[1] === 'merge');

describe('publishReports, risk tiers', () => {
  it('opens a ready pull request and does not merge when the diff touches a review path', async () => {
    const { report, gh } = await land({ policy: AUTH_REVIEW, changed: 'src/auth/login.ts\n' });

    expect(report?.pr).toBe(PR);
    expect(report?.merge).toBeInstanceOf(Error);
    expect((report?.merge as Error).message).toMatch(
      /^Waiting for a human: .*src\/auth\/login\.ts/,
    );
    expect(created(gh)).not.toContain('--draft');
    expect(merged(gh)).toBe(false);
  });

  it('merges a diff that only touches auto paths', async () => {
    const { report, gh } = await land({ policy: AUTH_REVIEW, changed: 'src/ui/a.ts\n' });

    expect(report?.merge).toBe('merged');
    expect(merged(gh)).toBe(true);
  });

  it('holds a diff that edits the policy file, even when the policy marks it auto', async () => {
    const { report, gh } = await land({
      policy: '{"paths":{".sandwright/**":"auto"}}',
      changed: '.sandwright/policy.json\n',
    });

    expect(report?.merge).toBeInstanceOf(Error);
    expect(merged(gh)).toBe(false);
  });

  it('holds everything when the policy file is invalid', async () => {
    const { report, gh } = await land({ policy: '{"paths":', changed: 'docs/a.md\n' });

    expect((report?.merge as Error).message).toContain('invalid');
    expect(merged(gh)).toBe(false);
  });

  it('keeps today when there is no policy file', async () => {
    const { report } = await land({ changed: 'src/auth/login.ts\n' });

    expect(report?.merge).toBe('merged');
  });

  it('never reads the policy when the project does not auto-merge', async () => {
    const { report, git } = await land({
      policy: AUTH_REVIEW,
      changed: 'src/auth/login.ts\n',
      merge: false,
    });

    expect(report?.merge).toBeUndefined();
    expect(git.mock.calls.some(([args]) => args.includes('.sandwright/policy.json'))).toBe(false);
  });
});
