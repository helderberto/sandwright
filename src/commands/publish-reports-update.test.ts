import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { publishReports } from './publish-reports.ts';

const job = (issue: { number: number; title: string }) => ({
  brief: '/p.md',
  branch: `sandwright/${issue.number}-s1`,
  issue,
  pull: null,
});
const sort = { number: 670, title: 'Sort' };

describe('publishReports, with main moving', () => {
  it('brings each pull request up to date with main before its merge, one at a time', async () => {
    const order: string[] = [];
    const git = vi.fn(async (args: readonly string[]) => (args[0] === 'rev-list' ? '3\n' : ''));
    const gh = vi.fn(async (args: readonly string[]) => {
      if (args[1] === 'create') {
        return `https://github.com/me/app/pull/${args[args.indexOf('--head') + 1]}\n`;
      }
      if (args[1] === 'merge') {
        order.push(`merge ${args[2]}`);
      }
      return '';
    });
    const update = vi.fn(async ({ job, base }: { job: { branch: string }; base: string }) => {
      order.push(`update ${job.branch} with ${base}`);
    });

    await publishReports({
      reports: [
        { job: job(sort), outcome: { commits: 1, completed: true } },
        { job: job({ number: 671, title: 'Filter' }), outcome: { commits: 1, completed: true } },
      ],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      update,
    });

    expect(order).toEqual([
      'update sandwright/670-s1 with origin/main',
      'merge https://github.com/me/app/pull/sandwright/670-s1',
      'update sandwright/671-s1 with origin/main',
      'merge https://github.com/me/app/pull/sandwright/671-s1',
    ]);
  });

  it('skips the update of a branch already up to date with main', async () => {
    const update = vi.fn(async () => {});
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );

    const [report] = await publishReports({
      reports: [{ job: job(sort), outcome: { commits: 1, completed: true } }],
      tools: {
        gh,
        git: vi.fn(async (args: readonly string[]) => (args[0] === 'rev-list' ? '0\n' : '')),
      },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      update,
    });

    expect(update).not.toHaveBeenCalled();
    expect(report?.merge).toBe('merged');
  });

  it('leaves the pull request open, with the reason, when the update fails', async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );
    const reason = new Error('origin/main moved, and the branch conflicts with it in src/a.ts');

    const [report] = await publishReports({
      reports: [{ job: job(sort), outcome: { commits: 1, completed: true } }],
      tools: {
        gh,
        git: vi.fn(async (args: readonly string[]) => (args[0] === 'rev-list' ? '1\n' : '')),
      },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
      update: vi.fn(async () => {
        throw reason;
      }),
    });

    expect(report).toMatchObject({ pr: 'https://github.com/me/app/pull/9', merge: reason });
    expect(gh.mock.calls.some(([args]) => args[1] === 'merge')).toBe(false);
  });
});
