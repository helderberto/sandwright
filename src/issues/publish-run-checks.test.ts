import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { publishRun } from './publish-run.ts';

describe('publishRun, checks section', () => {
  it("says in the pull request's body whether the new tests fail without the change", async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');

    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue: { number: 1, title: 'T' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        pullRequest: DEFAULT_SETTINGS.pullRequest,
        draft: false,
        reviews: [],
        failFirst: { failed: 3, total: 4 },
      },
    });

    expect(gh.mock.calls[0]?.[0].at(-1)).toContain(
      '## Checks\n\nNew tests fail without the change: yes (3 of 4 failed on the default branch)',
    );
  });

  it('names the flaky tests a check failed on, which the run went past', async () => {
    const gh = vi.fn<Exec>(async () => 'https://github.com/me/app/pull/9');

    await publishRun({
      tools: { gh, git: vi.fn(async () => '') },
      run: {
        branch: 'b',
        issue: { number: 1, title: 'T' },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        pullRequest: DEFAULT_SETTINGS.pullRequest,
        draft: false,
        reviews: [],
        flaky: [
          { file: 'src/a.test.ts', how: 'passed alone' },
          { file: 'src/b.test.ts', how: 'failed on the base commit' },
        ],
      },
    });

    const body = gh.mock.calls[0]?.[0].at(-1);
    expect(body).toContain(
      '## Checks\n\nFlaky tests the branch did not touch, which failed a check and were rerun: `src/a.test.ts` (passed alone), `src/b.test.ts` (failed on the base commit)',
    );
  });
});
