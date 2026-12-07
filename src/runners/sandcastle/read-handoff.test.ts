import { readHandoff } from './read-handoff.ts';

const ok = (out: string) => ({ exitCode: 0, stdout: out, stderr: '' });

describe('readHandoff', () => {
  it('reads the note, the commits since the run began and git status', async () => {
    const answers: Readonly<Record<string, string>> = {
      "cat '.sandcastle/handoff.md' 2>/dev/null || true": 'Next: the flag.',
      'git log --oneline abc123..HEAD': 'd4e5f6a feat: parse it',
      'git status --short': ' M src/cli.ts',
    };
    const exec = vi.fn(async (command: string) => ok(answers[command] ?? ''));

    await expect(readHandoff({ exec, base: 'abc123' })).resolves.toEqual({
      note: 'Next: the flag.',
      log: 'd4e5f6a feat: parse it',
      status: ' M src/cli.ts',
    });
    expect(exec).toHaveBeenCalledTimes(3);
  });
});
