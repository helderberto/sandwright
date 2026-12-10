import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { publishReports } from './publish-reports.ts';

const sort = { number: 670, title: 'Sort' };
const PR = 'https://github.com/me/app/pull/9';
const job = { brief: '/p.md', branch: 'sandwright/670-s1', issue: sort, pull: null };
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
  const gh = vi.fn(async (args: readonly string[]) => {
    const key = args.slice(0, 2).join(' ');
    if (key === 'pr create') {
      return `${PR}\n`;
    }
    return key === 'issue create' ? 'https://github.com/me/app/issues/12\n' : '';
  });
  return { git, gh };
};

const calls = (gh: ReturnType<typeof fakes>['gh']) =>
  gh.mock.calls.map(([args]) => args.slice(0, 2).join(' '));

describe('publishReports, criteria only a person can check', () => {
  it('merges as usual, then opens a follow-up issue for the criteria', async () => {
    const { git, gh } = fakes('src/sort.ts\n');

    const [report] = await publishReports({
      reports: [{ job, outcome }],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      holdPaths: ['src/auth'],
    });

    expect(report).toMatchObject({
      pr: PR,
      merge: 'merged',
      followUp: 'https://github.com/me/app/issues/12',
    });
    expect(calls(gh)).toEqual(['pr create', 'issue edit', 'pr merge', 'api -X', 'issue create']);
    const create = gh.mock.calls.find(([args]) => args[1] === 'create' && args[0] === 'issue');
    expect(create?.[0]).toContain('hitl');
    expect(create?.[0].join(' ')).toContain(PR);
  });

  it('opens a draft with the checklist, merges nothing and opens no follow-up when it touches holdPaths', async () => {
    const { git, gh } = fakes('src/auth/login.ts\n');

    const [report] = await publishReports({
      reports: [{ job, outcome }],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      holdPaths: ['src/auth'],
    });

    expect(report).toMatchObject({ pr: PR });
    expect(report?.merge).toBeUndefined();
    expect(report?.followUp).toBeUndefined();
    expect(calls(gh)).toEqual(['pr create', 'issue edit']);
    const create = gh.mock.calls.find(([args]) => args[0] === 'pr')?.[0] ?? [];
    expect(create).toContain('--draft');
    expect(create[create.indexOf('--body') + 1]).toContain('- [ ] Run it on a Mac');
  });

  it('opens no follow-up when nothing is left for a person', async () => {
    const { git, gh } = fakes('');

    await publishReports({
      reports: [{ job, outcome: { commits: 1, completed: true } }],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(calls(gh)).toEqual(['pr create', 'issue edit', 'pr merge', 'api -X']);
  });

  it('opens no follow-up for a pull request that did not merge', async () => {
    const { git, gh } = fakes('');
    gh.mockImplementation(async (args) => {
      if (args[1] === 'merge') {
        throw new Error('blocked');
      }
      return args[1] === 'create' ? `${PR}\n` : '';
    });

    const [report] = await publishReports({
      reports: [{ job, outcome }],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(report?.merge).toBeInstanceOf(Error);
    expect(report?.followUp).toBeUndefined();
  });
});
