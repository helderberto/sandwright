import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it, testLanding } from '#/test-support';
import { publishReports } from './publish-reports.ts';

const PR = 'https://github.com/me/app/pull/9';

describe('publishReports, evidence', () => {
  const job = {
    brief: '/p.md',
    branch: 'sandwright/7-s1',
    issue: { number: 7, title: 'Sort' },
    pull: null,
  };

  const gh = vi.fn(async (args: readonly string[]) => {
    const key = args.slice(0, 2).join(' ');
    if (key === 'pr create') {
      return `${PR}\n`;
    }
    return key === 'repo view' ? 'https://github.com/me/app\n' : '';
  });

  const land = (evidence: readonly { name: string; path: string }[]) =>
    publishReports({
      reports: [{ job, outcome: { commits: 1, completed: true, evidence } }],
      ...testLanding({ tools: { gh, git: async () => '' }, merge: false }),
    });

  it("comments the run's images on its pull request and reports their links", async ({
    tempDir,
  }) => {
    const path = join(tempDir, 'home.png');
    await writeFile(path, 'png');

    const [report] = await land([{ name: 'light-360-home.png', path }]);

    expect(report?.evidence?.map(({ name }) => name)).toEqual(['light-360-home.png']);
    expect(gh.mock.calls.some(([args]) => args[0] === 'pr' && args[1] === 'comment')).toBe(true);
  });

  it('still publishes the run when the images cannot be uploaded', async ({ tempDir }) => {
    const [report] = await land([{ name: 'a.png', path: join(tempDir, 'missing.png') }]);

    expect(report).toMatchObject({ pr: PR });
    expect(report?.evidence ?? []).toEqual([]);
  });
});
