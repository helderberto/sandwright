import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { ExecError } from '#/exec';
import { publishReports } from './publish-reports.ts';

const job = (issue: { number: number; title: string } | null) => ({
  brief: '/p.md',
  branch: `sandwright/${issue?.number ?? 'brief'}-s1`,
  issue,
  pull: null,
});
const sort = { number: 670, title: 'Sort' };

describe('publishReports', () => {
  it("updates an adopted run's pull request on its branch, then merges it, opening none", async () => {
    const pull = { number: 686, url: 'https://github.com/me/app/pull/686', branch: 'fix/sort' };
    const git = vi.fn(async (args: readonly string[]) => (args[0] === 'log' ? 'fix: x\n' : ''));
    const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');

    const [report] = await publishReports({
      reports: [
        {
          job: { brief: '/p.md', branch: 'fix/sort', issue: sort, pull },
          outcome: { commits: 1, completed: true },
        },
      ],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(report).toMatchObject({ pr: pull.url, merge: 'merged' });
    expect(git).toHaveBeenCalledWith(['push', 'origin', 'fix/sort']);
    expect(gh.mock.calls.map(([args]) => args.slice(0, 2).join(' '))).toEqual([
      'pr comment',
      'issue edit',
      'pr merge',
      'api -X',
    ]);
  });

  it("lists the run's review rounds and fail-first result in the pull request it opens", async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );

    await publishReports({
      reports: [
        {
          job: job(sort),
          outcome: {
            commits: 1,
            completed: true,
            reviews: [{ verdict: 'approve', findings: [] }],
            failFirst: { failed: 1, total: 1 },
          },
        },
      ],
      tools: { gh, git: vi.fn(async () => '') },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: false,
    });

    const create = gh.mock.calls.find(([args]) => args[1] === 'create');
    expect(create?.[0].at(-1)).toContain('Round 1: approve');
    expect(create?.[0].at(-1)).toContain('New tests fail without the change: yes (1 of 1');
  });

  it("checks a pull request's branch against the fetched default branch before merging it", async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'merge-tree') {
        throw new ExecError({ message: 'conflict', stdout: 'abc\nsrc/sort.ts\n', exitCode: 1 });
      }
      return '';
    });
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );

    const [report] = await publishReports({
      reports: [{ job: job(sort), outcome: { commits: 2, completed: true } }],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(report?.merge).toEqual(
      new Error("it doesn't merge cleanly into main: it conflicts in src/sort.ts"),
    );
    expect(git).toHaveBeenCalledWith([
      'fetch',
      'origin',
      '+refs/heads/main:refs/remotes/origin/main',
    ]);
    expect(gh.mock.calls.some(([args]) => args[1] === 'merge')).toBe(false);
  });

  it('publishes only issue runs that finished with commits', async () => {
    const git = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );

    const reports = await publishReports({
      reports: [
        { job: job(sort), outcome: { commits: 2, completed: true } },
        { job: job({ number: 671, title: 'Half' }), outcome: { commits: 1, completed: false } },
        { job: job({ number: 672, title: 'Empty' }), outcome: { commits: 0, completed: true } },
        { job: job(null), outcome: { commits: 3, completed: true } },
      ],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: false,
    });

    expect(reports.map(({ pr }) => pr)).toEqual([
      'https://github.com/me/app/pull/9',
      undefined,
      undefined,
      undefined,
    ]);
    expect(git.mock.calls.filter(([args]) => args[0] === 'push')).toHaveLength(1);
  });

  it('keeps the error when publishing fails', async () => {
    const git = vi.fn(async () => {
      throw new Error('git push failed: denied');
    });

    const [report] = await publishReports({
      reports: [{ job: job(sort), outcome: { commits: 2, completed: true } }],
      tools: { gh: vi.fn(), git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: false,
    });

    expect(report?.pr).toEqual(new Error('git push failed: denied'));
  });

  it('merges finished runs when asked: issue runs on GitHub, brief runs into the checked-out branch', async () => {
    const git = vi.fn(async (args: readonly string[]) =>
      args[0] === 'symbolic-ref' ? 'main\n' : '',
    );
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );

    const reports = await publishReports({
      reports: [
        { job: job(sort), outcome: { commits: 2, completed: true } },
        { job: job(null), outcome: { commits: 3, completed: true } },
        { job: job(null), outcome: { commits: 1, completed: false, failedCheck: 'npm test' } },
      ],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(reports.map(({ pr, merge }) => ({ pr, merge }))).toEqual([
      { pr: 'https://github.com/me/app/pull/9', merge: 'merged' },
      { pr: undefined, merge: 'merged into main' },
      { pr: undefined, merge: undefined },
    ]);
    expect(gh.mock.calls.map(([args]) => args.slice(0, 2).join(' '))).toEqual([
      'pr create',
      'issue edit',
      'pr merge',
      'api -X',
    ]);
    expect(gh.mock.calls[0]?.[0]).not.toContain('--draft');
    expect(git.mock.calls.filter(([args]) => args[0] === 'merge')).toHaveLength(1);
  });

  it('merges one run at a time, in order', async () => {
    const order: string[] = [];
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'merge') {
        order.push(`start ${args.at(-1)}`);
        await new Promise((resolve) => setImmediate(resolve));
        order.push(`end ${args.at(-1)}`);
      }
      return args[0] === 'symbolic-ref' ? 'main\n' : '';
    });
    const brief = (name: string) => ({
      brief: `/${name}.md`,
      branch: `sandwright/${name}-s1`,
      issue: null,
      pull: null,
    });

    await publishReports({
      reports: [
        { job: brief('a'), outcome: { commits: 1, completed: true } },
        { job: brief('b'), outcome: { commits: 1, completed: true } },
      ],
      tools: { gh: vi.fn(), git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(order).toEqual([
      'start sandwright/a-s1',
      'end sandwright/a-s1',
      'start sandwright/b-s1',
      'end sandwright/b-s1',
    ]);
  });
});
