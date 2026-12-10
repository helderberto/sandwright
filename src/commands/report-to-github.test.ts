import * as issues from '#/issues';
import type { Report } from '#/report';

import { reportToGithub } from './report-to-github.ts';

const report = (needsYou: string): Report => ({
  needsYou: [needsYou],
  merged: [],
  reverted: [],
  flaky: [],
  costUsd: null,
  firstTry: { merged: 0, firstTry: 0 },
});

describe('reportToGithub', () => {
  it("posts each project's own report, and one project failing leaves the rest", async () => {
    const post = vi.spyOn(issues, 'postReport').mockImplementation(async ({ text }) => {
      if (text.includes('broken')) {
        throw new Error('no gh');
      }
    });

    await reportToGithub({
      repos: ['/code/a', '/code/b'],
      reportFor: async (repo) => report(repo === '/code/a' ? 'broken' : 'fine'),
    });

    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[1]?.[0].text).toContain('fine');
  });
});
