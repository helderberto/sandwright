import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { planJobs } from './plan-jobs.ts';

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
  labels: DEFAULT_LABEL_NAMES,
  settings: DEFAULT_SETTINGS,
  setup: [],
  beforeRun: [],
  afterRun: [],
  checks: [],
  copyToWorktree: [],
  env: {},
  sandbox: 'sandwright',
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
  url: `https://github.com/me/repo/issues/${number}`,
  labels: [{ name: 'agent-ready' }, ...(number === 671 ? [{ name: 'area:dashboard' }] : [])],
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
      { number: 670, title: 'Issue 670', url: 'https://github.com/me/repo/issues/670', areas: [] },
      {
        number: 671,
        title: 'Issue 671',
        url: 'https://github.com/me/repo/issues/671',
        areas: ['dashboard'],
      },
    ]);
    expect(jobs[0]?.brief).toMatch(/issue-prompt\.md$/);
    expect(jobs[0]?.promptArgs).toMatchObject({
      ISSUE_NUMBER: '670',
      SPEC: '#669 Spec\n\nSpec body',
    });
    expect(gh.mock.calls.filter(([args]) => args[2] === '669')).toHaveLength(1);
  });

  it('passes on that an issue is labelled refactor', async () => {
    const labelled = { ...issue(5, null), labels: [{ name: 'agent-ready' }, { name: 'refactor' }] };
    const gh = vi.fn(async (args: readonly string[]) =>
      args[0] === 'pr' ? '[]' : JSON.stringify([labelled]),
    );

    const [job] = await planJobs({ issues: [], plan, stamp: 's1', paths, gh, git: vi.fn() });

    expect(job?.issue).toMatchObject({ number: 5, refactor: true });
  });

  it("runs an issue on its route's model", async () => {
    const labelled = {
      ...issue(5, null),
      labels: [{ name: 'agent-ready' }, { name: 'size:small' }],
    };
    const gh = vi.fn(async (args: readonly string[]) =>
      args[0] === 'pr' ? '[]' : JSON.stringify([labelled]),
    );
    const routed = {
      ...plan,
      settings: { ...DEFAULT_SETTINGS, routes: [{ size: 'small', model: 'cheap' }] },
    };

    const [job] = await planJobs({
      issues: [],
      plan: routed,
      stamp: 's1',
      paths,
      gh,
      git: vi.fn(),
    });

    expect(job?.model).toBe('cheap');
  });

  it.each([
    ['plans first an issue labelled plan', ['agent-ready', 'plan'], /plan-prompt\.md$/],
    [
      'builds an issue whose plan was approved',
      ['agent-ready', 'plan', 'plan-ok'],
      /issue-prompt\.md$/,
    ],
  ])('%s', async (_name, names, brief) => {
    const labelled = { ...issue(5, null), labels: names.map((name) => ({ name })) };
    const gh = vi.fn(async (args: readonly string[]) =>
      args[0] === 'pr' ? '[]' : JSON.stringify([labelled]),
    );

    const [job] = await planJobs({ issues: [], plan, stamp: 's1', paths, gh, git: vi.fn() });

    expect(job?.brief).toMatch(brief);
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
