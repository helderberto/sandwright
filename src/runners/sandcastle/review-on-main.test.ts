import { claudeCode } from '#/agents';
import { reviewOnMain } from './review-on-main.ts';

const MERGE = "git merge --no-edit 'refs/remotes/origin/main'";

const fakeExec = () =>
  vi.fn<
    (
      command: string,
      options?: { stdin?: string },
    ) => Promise<{
      exitCode: number;
      stdout: string;
      stderr: string;
    }>
  >(async (command) => ({
    exitCode: 0,
    stdout: command.startsWith('claude')
      ? '<review>{"verdict":"approve","findings":[]}</review>'
      : '',
    stderr: '',
  }));

const run = {
  checks: ['npm test'],
  log: async () => {},
  review: {
    task: 'Add a README section',
    base: 'abc123',
    agent: claudeCode,
    model: 'claude-sonnet-5-5',
  },
};

describe('reviewOnMain', () => {
  it('merges the freshly fetched default branch in before the reviewer reads the diff', async () => {
    const exec = fakeExec();

    await reviewOnMain({
      sandbox: { exec, fetchMain: async () => 'refs/remotes/origin/main' },
      run,
    });

    const commands = exec.mock.calls.map(([command]) => command);
    const diff = commands.findIndex((command) => command.startsWith('git diff --no-ext-diff'));
    expect(commands.indexOf(MERGE)).toBeGreaterThanOrEqual(0);
    expect(commands.indexOf(MERGE)).toBeLessThan(diff);
    expect(commands[diff]).toContain("git merge-base HEAD 'refs/remotes/origin/main'");
  });

  it('reviews the branch as it is when the default branch cannot be fetched', async () => {
    const exec = fakeExec();

    const output = await reviewOnMain({
      sandbox: { exec, fetchMain: () => Promise.reject(new Error('no origin')) },
      run,
    });

    expect(exec).not.toHaveBeenCalledWith(MERGE);
    expect(output).toContain('"verdict":"approve"');
  });
});
