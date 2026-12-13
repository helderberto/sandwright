import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { fakeExec, runRecord } from '#/test-support';
import { planJobs } from './plan-jobs.ts';

const plan = {
  repo: '/home/me/app',
  briefs: [],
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

const gh = vi.fn(async (args: readonly string[]) => {
  if (args[0] === 'pr') {
    return '[]';
  }
  return JSON.stringify([
    {
      number: 650,
      title: 'Issue 650',
      body: 'Body',
      url: 'https://github.com/me/app/issues/650',
      labels: [{ name: 'agent-ready' }],
      blockedBy: { nodes: [] },
      parent: null,
    },
  ]);
});

const kept = (suffix: string, overrides: Parameters<typeof runRecord>[0] = {}) =>
  runRecord({
    id: `sandwright-650-issue-650-${suffix}`,
    branch: `sandwright/650-issue-650-${suffix}`,
    issue: { number: 650, title: 'Issue 650' },
    status: 'stopped',
    error: 'Budget exceeded',
    commits: 3,
    queuedAt: `2026-12-0${suffix}T09:30:00.000Z`,
    ...overrides,
  });

const gitWith = ({ branches, ahead }: { branches: readonly string[]; ahead: number }) =>
  fakeExec({
    'worktree list --porcelain': '',
    'symbolic-ref -q refs/remotes/origin/HEAD': 'refs/remotes/origin/main',
    ...Object.fromEntries(
      branches.flatMap((branch) => [
        [`rev-parse --verify -q refs/heads/${branch}`, 'abc'],
        [`rev-list --count refs/remotes/origin/main..refs/heads/${branch}`, `${ahead}\n`],
      ]),
    ),
  });

const planWith = ({
  records,
  branches,
  ahead = 3,
  fresh = false,
}: {
  records: ReturnType<typeof kept>[];
  branches: readonly string[];
  ahead?: number;
  fresh?: boolean;
}) =>
  planJobs({
    issues: [],
    fresh,
    plan,
    stamp: 's9',
    paths,
    gh,
    git: gitWith({ branches, ahead }),
    records: async () => records,
  });

describe('planJobs continuing a kept branch', () => {
  it('continues the kept branch and carries why the earlier run ended', async () => {
    const earlier = kept('1');

    const [job] = await planWith({ records: [earlier], branches: [earlier.branch] });

    expect(job?.branch).toBe(earlier.branch);
    expect(job?.pull).toBeNull();
    expect(job?.earlier?.ended).toBe('budget');
  });

  it('takes the most recent kept run', async () => {
    const older = kept('1');
    const newer = kept('2', { error: 'Agent idle for 600 seconds', status: 'failed' });

    const [job] = await planWith({
      records: [older, newer],
      branches: [older.branch, newer.branch],
    });

    expect(job?.branch).toBe(newer.branch);
    expect(job?.earlier?.ended).toBe('idle');
  });

  it.each([
    ['resolved', { resolvedAt: '2026-12-07T00:00:00.000Z', resolvedReason: 'handled' }],
    ['done', { status: 'done' as const }],
    ['live', { status: 'running' as const }],
    ['of another repo', { repo: '/home/me/other' }],
  ])('ignores a run %s', async (_label, overrides) => {
    const earlier = kept('1', overrides);

    const [job] = await planWith({ records: [earlier], branches: [earlier.branch] });

    expect(job?.branch).toBe('sandwright/650-issue-650-s9');
    expect(job?.earlier).toBeUndefined();
  });

  it('continues the branch of an interrupted run whose record counted no commits', async () => {
    const earlier = kept('1', { status: 'interrupted', error: null, commits: null });

    const [job] = await planWith({ records: [earlier], branches: [earlier.branch] });

    expect(job?.branch).toBe(earlier.branch);
  });

  it('counts the commits from git, not from the record', async () => {
    const earlier = kept('1', { commits: 7 });

    const [job] = await planWith({ records: [earlier], branches: [earlier.branch], ahead: 0 });

    expect(job?.branch).toBe('sandwright/650-issue-650-s9');
    expect(job?.earlier).toBeUndefined();
  });

  it('ignores a discarded run, whose branch is gone', async () => {
    const [job] = await planWith({ records: [kept('1')], branches: [] });

    expect(job?.branch).toBe('sandwright/650-issue-650-s9');
  });

  it('starts a new branch with fresh', async () => {
    const earlier = kept('1');

    const [job] = await planWith({
      records: [earlier],
      branches: [earlier.branch],
      fresh: true,
    });

    expect(job?.branch).toBe('sandwright/650-issue-650-s9');
    expect(job?.earlier).toBeUndefined();
  });
});
