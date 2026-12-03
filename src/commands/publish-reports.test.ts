import { publishReports } from './publish-reports.ts';

const job = (issue: { number: number; title: string } | null) => ({
  brief: '/p.md',
  branch: `sandwright/${issue?.number ?? 'brief'}-s1`,
  issue,
});
const sort = { number: 670, title: 'Sort' };

describe('publishReports', () => {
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
    });

    expect(report?.pr).toEqual(new Error('git push failed: denied'));
  });
});
