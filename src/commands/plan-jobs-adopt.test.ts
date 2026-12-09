import { ExecError } from '#/exec';
import { fakeExec } from '#/test-support';
import { planJobs } from './plan-jobs.ts';
import { publishReports } from './publish-reports.ts';

const noCommands = { setup: [], beforeRun: [], afterRun: [], checks: [] };
const plan = {
  repo: '/w/repo',
  briefs: ['/w/repo/.sandwright/briefs/a.md'],
  maxIterations: 4,
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  budgetMs: null,
  parallel: 2,
  merge: false,
  review: false,
  reviewModel: null,
  failFirst: null,
  ...noCommands,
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
const adoptingGh = (pull: Record<string, unknown> = {}, view: Record<string, unknown> = {}) =>
  vi.fn(async (args: readonly string[]) => {
    const command = args.slice(0, 2).join(' ');
    if (command === 'pr list') {
      return JSON.stringify([rawPull(pull)]);
    }
    if (command === 'pr view') {
      return JSON.stringify(
        args[4]?.startsWith('number') ? rawPull(pull) : { ...pullView, ...view },
      );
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

  it.each(['UNKNOWN', 'MERGEABLE'])(
    'checks for conflicts on the host, never trusting GitHub mergeable %s',
    async (mergeable) => {
      const gh = adoptingGh({}, { mergeable });
      const git = vi.fn(async (args: readonly string[]) => {
        if (args[0] === 'merge-tree') {
          throw new ExecError({ message: 'conflict', stdout: 'abc\nsrc/sort.ts\n', exitCode: 1 });
        }
        return args[0] === 'rev-list' ? '2\n' : '';
      });

      const [job] = await planJobs({ issues: [670], plan, stamp: 's2', paths, gh, git });

      expect(job?.promptArgs.PULL).toContain(
        '### Merge conflicts\n\nMerging origin/main into it conflicts in:\n\n- src/sort.ts',
      );
      expect(job?.promptArgs.PULL).toContain('It is 2 commits behind origin/main.');
      const fetches = git.mock.calls.filter(([args]) => args[0] === 'fetch');
      expect(fetches.map(([args]) => args[2])).toEqual([
        'sandwright/670-issue-670-s1:sandwright/670-issue-670-s1',
        '+refs/heads/main:refs/remotes/origin/main',
      ]);
    },
  );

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
      { branch: 'fix/sort', issue: { number: 670, title: 'Issue 670', areas: [] } },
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
    const git = fakeExec({ 'worktree list --porcelain': '' });

    await expect(
      planJobs({ issues: [670], plan, stamp: 's2', paths, gh: adoptingGh(), git }),
    ).rejects.toThrow(
      "Can't adopt PR #686: fetching sandwright/670-issue-670-s1 failed: fetch origin sandwright/670-issue-670-s1:sandwright/670-issue-670-s1 failed",
    );
  });

  it('runs on the pull request branch and pushes back to it, never opening a second one', async () => {
    const gh = adoptingGh();
    const git = vi.fn(async (args: readonly string[]) => (args[0] === 'log' ? 'fix: x\n' : ''));
    const [job] = await planJobs({ issues: [670], plan, stamp: 's2', paths, gh, git });
    if (job === undefined) {
      throw new Error('No job');
    }

    await publishReports({
      reports: [{ job, outcome: { commits: 1, completed: true } }],
      tools: { gh, git },
      secrets: [],
      merge: false,
    });

    const branch = 'sandwright/670-issue-670-s1';
    expect(job.branch).toBe(branch);
    expect(git).toHaveBeenCalledWith(['push', 'origin', branch]);
    expect(git.mock.calls.filter(([args]) => args[0] === 'push')).toHaveLength(1);
    expect(gh.mock.calls.some(([args]) => args[0] === 'pr' && args[1] === 'create')).toBe(false);
    expect(gh).toHaveBeenCalledWith(expect.arrayContaining(['pr', 'comment', '686']));
  });
});
