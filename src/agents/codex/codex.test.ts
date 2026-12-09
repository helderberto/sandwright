import { codex } from './codex.ts';

describe('codex', () => {
  it('is named codex', () => {
    expect(codex.name).toBe('codex');
  });

  it('starts headless with the prompt on stdin and the model', () => {
    expect(
      codex.headless({
        prompt: 'Fix it',
        model: 'gpt-5.1-codex-max',
        settings: { extraArgs: [], config: {} },
      }),
    ).toEqual({
      command:
        "codex exec --json --dangerously-bypass-approvals-and-sandbox -m 'gpt-5.1-codex-max'",
      stdin: 'Fix it',
    });
  });

  it('leaves Claude settings out of the command', () => {
    const { command } = codex.headless({
      prompt: 'x',
      model: 'm',
      settings: { extraArgs: ['--plugin-dir', '/skills'], config: { permissions: {} } },
    });

    expect(command).not.toContain('plugin-dir');
    expect(command).not.toContain('permissions');
  });

  it('reports nothing about a line it does not read', () => {
    expect(codex.parseLine('{"type":"turn.started"}')).toEqual({
      activity: null,
      contextSize: null,
      costUsd: null,
    });
  });

  it('logs in with an OpenAI API key', () => {
    expect(codex.loginKeys).toEqual(['OPENAI_API_KEY']);
    expect(codex.hasLogin({ OPENAI_API_KEY: 'x' })).toBe(true);
    expect(codex.hasLogin({ OPENAI_API_KEY: '' })).toBe(false);
    expect(codex.hasLogin({ CLAUDE_CODE_OAUTH_TOKEN: 'x' })).toBe(false);
  });
});
