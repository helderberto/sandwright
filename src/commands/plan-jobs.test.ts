import { planJobs } from './plan-jobs.ts';

const plan = {
  repo: '/w/repo',
  briefs: ['/w/repo/.sandwright/briefs/a.md'],
  maxIterations: 4,
  model: 'claude-opus-5-5',
  budgetMs: null,
  parallel: 2,
  merge: false,
  setup: [],
  checks: [],
  copyToWorktree: [],
  env: {},
  sandbox: 'seatbelt',
} as const;
const paths = {
  skillsDir: '/s',
  claudeHome: '/h',
  logsDir: '/logs',
  toolchain: { env: {}, mounts: [] },
};

const issue = (number: number, parent: number | null) => ({
  number,
  title: `Issue ${number}`,
  body: `Body ${number}`,
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: parent === null ? null : { number: parent },
});

const fakeGh = () =>
  vi.fn(async (args: readonly string[]) => {
    if (args[0] === 'pr') {
      return '[]';
    }
    if (args[1] === 'list') {
      return JSON.stringify([issue(671, 669), issue(670, 669)]);
    }
    return JSON.stringify({ number: 669, title: 'Spec', body: 'Spec body', comments: [] });
  });

describe('planJobs', () => {
  it('builds one job per brief when no issues were asked for', async () => {
    const gh = fakeGh();

    const jobs = await planJobs({ issues: null, plan, stamp: 's1', paths, gh, git: vi.fn() });

    expect(jobs.map(({ name, issue }) => ({ name, issue }))).toEqual([{ name: 'a', issue: null }]);
    expect(gh).not.toHaveBeenCalled();
  });

  it('builds one job per ready issue from the issue prompt, reading each spec once', async () => {
    const gh = fakeGh();

    const jobs = await planJobs({ issues: [], plan, stamp: 's1', paths, gh, git: vi.fn() });

    expect(jobs.map(({ issue }) => issue)).toEqual([
      { number: 670, title: 'Issue 670' },
      { number: 671, title: 'Issue 671' },
    ]);
    expect(jobs[0]?.brief).toMatch(/issue-prompt\.md$/);
    expect(jobs[0]?.promptArgs).toMatchObject({
      ISSUE_NUMBER: '670',
      SPEC: '#669 Spec\n\nSpec body',
    });
    expect(gh.mock.calls.filter(([args]) => args[2] === '669')).toHaveLength(1);
  });

  it('puts the job on the branch given, to keep working on it', async () => {
    const jobs = await planJobs({
      issues: null,
      plan,
      stamp: 's2',
      paths,
      gh: fakeGh(),
      git: vi.fn(),
      branch: 'sandwright/a-s1',
    });

    expect(jobs.map(({ branch, logPath }) => ({ branch, logPath }))).toEqual([
      { branch: 'sandwright/a-s1', logPath: '/logs/a-s2.log' },
    ]);
  });
});

const PULL_URL = 'https://github.com/me/app/pull/686';

const rawPull = (overrides: Record<string, unknown> = {}) => ({
  number: 686,
  url: PULL_URL,
  headRefName: 'sandwright/670-issue-670-s1',
  state: 'OPEN',
  isDraft: false,
  isCrossRepository: false,
  closingIssuesReferences: [{ number: 670 }],
  ...overrides,
});

const pullView = {
  baseRefName: 'main',
  mergeable: 'MERGEABLE',
  commits: [{ oid: 'abcdef1234', messageHeadline: 'feat: sort (#670)' }],
  files: [],
  statusCheckRollup: [],
  reviews: [],
};

// gh as an adopting batch sees it: issues, open pull requests, and one pull request's details.
const adoptingGh = (pull: Record<string, unknown> = {}) =>
  vi.fn(async (args: readonly string[]) => {
    const command = args.slice(0, 2).join(' ');
    if (command === 'pr list') {
      return JSON.stringify([rawPull(pull)]);
    }
    if (command === 'pr view') {
      return JSON.stringify(args[4]?.startsWith('number') ? rawPull(pull) : pullView);
    }
    if (command === 'api graphql') {
      return JSON.stringify({
        data: { repository: { pullRequest: { reviewThreads: { nodes: [] } } } },
      });
    }
    if (command === 'issue list') {
      return JSON.stringify([issue(671, null), issue(670, null)]);
    }
    return JSON.stringify(issue(Number(args[2]), null));
  });

describe('planJobs adopting open pull requests', () => {
  it("puts an issue with an open pull request on that pull request's branch, from the adopt prompt", async () => {
    const git = vi.fn(async () => '');

    const jobs = await planJobs({ issues: [], plan, stamp: 's2', paths, gh: adoptingGh(), git });

    expect(jobs.map(({ branch, pull }) => ({ branch, pull }))).toEqual([
      {
        branch: 'sandwright/670-issue-670-s1',
        pull: { number: 686, url: PULL_URL, branch: 'sandwright/670-issue-670-s1' },
      },
      { branch: 'sandwright/671-issue-671-s2', pull: null },
    ]);
    expect(jobs[0]?.brief).toMatch(/pull-prompt\.md$/);
    expect(jobs[0]?.promptArgs).toMatchObject({ ISSUE_NUMBER: '670', PULL_NUMBER: '686' });
    expect(jobs[0]?.promptArgs.PULL).toContain('- abcdef1 feat: sort (#670)');
    expect(git).toHaveBeenCalledWith([
      'fetch',
      'origin',
      'sandwright/670-issue-670-s1:sandwright/670-issue-670-s1',
    ]);
  });

  it('starts fresh beside a pull request from a branch sandwright did not make', async () => {
    const jobs = await planJobs({
      issues: [670],
      plan,
      stamp: 's2',
      paths,
      gh: adoptingGh({ headRefName: 'fix/sort' }),
      git: vi.fn(),
    });

    expect(jobs.map(({ pull }) => pull)).toEqual([null]);
  });

  it('adopts it with --adopt-any', async () => {
    const jobs = await planJobs({
      issues: [670],
      adoptAny: true,
      plan,
      stamp: 's2',
      paths,
      gh: adoptingGh({ headRefName: 'fix/sort' }),
      git: vi.fn(async () => ''),
    });

    expect(jobs.map(({ branch }) => branch)).toEqual(['fix/sort']);
  });

  it('adopts the pull requests --pr names, from any branch', async () => {
    const gh = adoptingGh({ headRefName: 'fix/sort', isDraft: true });

    const jobs = await planJobs({
      issues: null,
      pulls: [686],
      plan,
      stamp: 's2',
      paths,
      gh,
      git: vi.fn(async () => ''),
    });

    expect(jobs.map(({ branch, issue }) => ({ branch, issue }))).toEqual([
      { branch: 'fix/sort', issue: { number: 670, title: 'Issue 670' } },
    ]);
    expect(gh.mock.calls.some(([args]) => args[1] === 'list')).toBe(false);
  });

  it.each([
    ['closed', { state: 'CLOSED' }, "Can't adopt PR #686: it is closed"],
    ['missing', null, "Can't adopt PR #686: gh pr view failed"],
  ])('refuses --pr for a pull request that is %s, with the reason', async (_, pull, reason) => {
    const gh =
      pull === null
        ? vi.fn(async (args: readonly string[]) => {
            throw new Error(`gh ${args.slice(0, 2).join(' ')} failed`);
          })
        : adoptingGh(pull);

    await expect(
      planJobs({ issues: null, pulls: [686], plan, stamp: 's2', paths, gh, git: vi.fn() }),
    ).rejects.toThrow(reason);
  });

  it("says so when it can't fetch the pull request's branch", async () => {
    const git = vi.fn(async () => {
      throw new Error('git fetch failed: non-fast-forward');
    });

    await expect(
      planJobs({ issues: [670], plan, stamp: 's2', paths, gh: adoptingGh(), git }),
    ).rejects.toThrow(
      "Can't adopt PR #686: fetching sandwright/670-issue-670-s1 failed: git fetch failed: non-fast-forward",
    );
  });
});
