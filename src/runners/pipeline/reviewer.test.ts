import { claudeCode, codex } from '#/agents';
import { reviewDiffCommand, reviewLog, runReviewer } from './reviewer.ts';

describe('reviewDiffCommand', () => {
  it('diffs against the default branch, falling back to where the run started', () => {
    const command = reviewDiffCommand('abc123');

    expect(command).toContain('git merge-base HEAD');
    expect(command).toContain('refs/remotes/origin/HEAD');
    expect(command).toContain('|| echo abc123');
  });

  it('diffs against the fetched default branch when given one', () => {
    const command = reviewDiffCommand('abc123', 'refs/remotes/origin/main');

    expect(command).toContain(
      `"$(git merge-base HEAD 'refs/remotes/origin/main' 2>/dev/null || echo abc123)"`,
    );
    expect(command).not.toContain('refs/remotes/origin/HEAD');
  });

  it('leaves out the handoff note, which never merges', () => {
    expect(
      reviewDiffCommand('abc123').endsWith("HEAD -- . ':(exclude).sandwright/handoff.md'"),
    ).toBe(true);
  });
});

describe('reviewLog', () => {
  it('names the verdict and each finding', () => {
    expect(
      reviewLog({
        verdict: 'changes',
        findings: [
          { file: 'src/a.ts', line: 3, problem: 'Off by one' },
          { file: '', line: null, problem: 'No tests' },
        ],
      }),
    ).toBe(
      '\nsandwright: review: changes\nsandwright: - src/a.ts:3: Off by one\nsandwright: - No tests\n',
    );
  });
});

describe('runReviewer', () => {
  const answers: Readonly<Record<string, string>> = {
    diff: '+++ b/README.md\n+## Development',
    agents: 'Tests beside each file.',
    claude: '<review>{"verdict":"approve","findings":[]}</review>',
  };

  const fakeExec = () =>
    vi.fn<Parameters<typeof runReviewer>[0]['exec']>(async (command) => {
      const key = command.startsWith('git')
        ? 'diff'
        : command.startsWith('cat')
          ? 'agents'
          : 'claude';
      return { exitCode: 0, stdout: answers[key] ?? '', stderr: '' };
    });

  it('gives a separate claude the task, the diff and AGENTS.md on stdin, and returns what it printed', async () => {
    const exec = fakeExec();

    const log = vi.fn<(text: string) => Promise<void>>(async () => {});

    const output = await runReviewer({
      exec,
      log,
      review: {
        task: 'Add a README section',
        base: 'abc123',
        agent: claudeCode,
        model: 'claude-sonnet-5-5',
      },
    });

    expect(output).toContain('<review>{"verdict":"approve"');
    const stdin = exec.mock.calls.at(-1)?.[1]?.stdin ?? '';
    expect(stdin).toContain('Add a README section');
    expect(stdin).toContain('+## Development');
    expect(stdin).toContain('Tests beside each file.');
    expect(exec.mock.calls.at(-1)?.[0]).toBe(claudeCode.reviewCommand('claude-sonnet-5-5'));
  });

  it('runs the review on the chosen agent, with the same typed verdict', async () => {
    const exec = vi.fn<Parameters<typeof runReviewer>[0]['exec']>(async (command) => ({
      exitCode: 0,
      stdout: command.startsWith('codex') ? (answers.claude ?? '') : '',
      stderr: '',
    }));
    const log = vi.fn<(text: string) => Promise<void>>(async () => {});

    const output = await runReviewer({
      exec,
      log,
      review: { task: 'Add a README section', base: 'abc123', agent: codex, model: 'gpt-5.1' },
    });

    expect(exec.mock.calls.at(-1)?.[0]).toBe(codex.reviewCommand('gpt-5.1'));
    expect(output).toContain('<review>{"verdict":"approve"');
    expect(log).toHaveBeenCalledWith('\nsandwright: review by codex on gpt-5.1\n');
    expect(log).toHaveBeenCalledWith('\nsandwright: review: approve\n');
  });

  it("gives the reviewer the agent's proposal for a guarded path", async () => {
    const exec = fakeExec();

    await runReviewer({
      exec,
      log: async () => {},
      review: {
        task: 'Add a README section',
        base: 'abc123',
        agent: claudeCode,
        model: 'claude-sonnet-5-5',
        proposal: 'Set `timeout-minutes: 30` in `.github/workflows/ci.yml`.',
      },
    });

    expect(exec.mock.calls.at(-1)?.[1]?.stdin ?? '').toContain(
      '<untrusted-proposal>\nSet `timeout-minutes: 30` in `.github/workflows/ci.yml`.',
    );
  });

  it('logs the reviewer, what it printed, and its verdict', async () => {
    const log = vi.fn<(text: string) => Promise<void>>(async () => {});

    await runReviewer({
      exec: fakeExec(),
      log,
      review: {
        task: 'Add a README section',
        base: 'abc123',
        agent: claudeCode,
        model: 'claude-sonnet-5-5',
      },
    });

    expect(log.mock.calls.map(([text]) => text)).toEqual([
      '\nsandwright: review by claude-code on claude-sonnet-5-5\n',
      answers.claude,
      '\nsandwright: review: approve\n',
    ]);
  });
});
