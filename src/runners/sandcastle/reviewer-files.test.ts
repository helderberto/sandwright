import { claudeCode } from '#/agents';
import { headFileCommand, runReviewer } from './reviewer.ts';

const CHANGES =
  '<review>{"verdict":"changes","findings":[{"file":"internal/ui/theme.go","line":null,"problem":"The diff never touches theme.go"}]}</review>';
const APPROVE = '<review>{"verdict":"approve","findings":[]}</review>';
const THEME = 'var AgentCodex = lipgloss.Color("#10a37f")';

// A stub reviewer that follows its prompt: it approves once it sees main's theme.go.
const fakeExec = () =>
  vi.fn<Parameters<typeof runReviewer>[0]['exec']>(async (command, options) => {
    if (command === headFileCommand('internal/ui/theme.go')) {
      return { exitCode: 0, stdout: THEME, stderr: '' };
    }
    if (command.startsWith('claude')) {
      const stdout = (options?.stdin ?? '').includes(THEME) ? APPROVE : CHANGES;
      return { exitCode: 0, stdout, stderr: '' };
    }
    return {
      exitCode: 0,
      stdout: command.startsWith('git diff') ? '+++ b/codex.go' : '',
      stderr: '',
    };
  });

const review = {
  task: 'Add Codex support. Add an `AgentCodex` color in `internal/ui/theme.go`.',
  base: 'abc123',
  agent: claudeCode,
  model: 'claude-sonnet-5-5',
};

describe('runReviewer, when a finding names a file', () => {
  it('rechecks with the file at HEAD, so a criterion main already meets passes', async () => {
    const exec = fakeExec();

    const output = await runReviewer({ exec, log: async () => {}, review });

    expect(output).toBe(APPROVE);
    const stdin = exec.mock.calls.at(-1)?.[1]?.stdin ?? '';
    expect(stdin).toContain(`<untrusted-file path="internal/ui/theme.go">\n${THEME}`);
  });

  it('asks only once when the review approves', async () => {
    const exec = vi.fn<Parameters<typeof runReviewer>[0]['exec']>(async () => ({
      exitCode: 0,
      stdout: APPROVE,
      stderr: '',
    }));

    await runReviewer({ exec, log: async () => {}, review });

    expect(exec.mock.calls.filter(([command]) => command.startsWith('claude'))).toHaveLength(1);
  });

  it('keeps the changes when the recheck still finds them', async () => {
    const exec = vi.fn<Parameters<typeof runReviewer>[0]['exec']>(async (command) => ({
      exitCode: 0,
      stdout: command.startsWith('claude') ? CHANGES : '',
      stderr: '',
    }));

    const output = await runReviewer({ exec, log: async () => {}, review });

    expect(output).toBe(CHANGES);
    expect(exec.mock.calls.filter(([command]) => command.startsWith('claude'))).toHaveLength(2);
  });
});

describe('headFileCommand', () => {
  it('quotes the path a reviewer named, so it runs nothing else', () => {
    expect(headFileCommand("a'; rm -rf /")).toContain("'HEAD:a'\\''; rm -rf /'");
  });
});
