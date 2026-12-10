import type { Exec } from '#/exec';
import { it, runRecord } from '#/test-support';
import { BRANCH, gh, git, watchIn } from './watch-runs-catch-up-support.ts';

describe('watchRuns restart', () => {
  it("closes sandwright's pull request after the second failed catch-up and runs the issue again", async ({
    tempDir,
  }) => {
    const calls: string[] = [];
    const recording: Exec = async (args) => {
      calls.push(args.join(' '));
      if (args.join(' ').startsWith('issue view 11 --json comments')) {
        return JSON.stringify({ comments: [] });
      }
      return gh(args);
    };
    const { done } = watchIn({
      tempDir,
      outcome: { commits: 0, completed: false },
      waits: 3,
      tools: { gh: recording, git, records: async () => [runRecord({ branch: BRANCH })] },
    });

    await done;

    expect(calls.filter((call) => call.startsWith('pr close 21'))).toHaveLength(1);
  });
});
