import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { publishReports } from './publish-reports.ts';

const job = {
  brief: '/p.md',
  branch: 'sandwright/670-s1',
  issue: { number: 670, title: 'Sort' },
  pull: null,
};

describe('publishReports, flaky tests', () => {
  it("says which flaky tests the run went past in the pull request's body", async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      args[1] === 'create' ? 'https://github.com/me/app/pull/9\n' : '',
    );

    await publishReports({
      reports: [
        {
          job,
          outcome: {
            commits: 1,
            completed: true,
            flaky: [{ file: 'src/a.test.ts', how: 'passed alone' }],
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
    expect(create?.[0].at(-1)).toContain('`src/a.test.ts` (passed alone)');
  });
});
