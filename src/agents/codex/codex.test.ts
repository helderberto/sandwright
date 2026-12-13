import { authStamp } from './auth-stamp.ts';
import { loginRefusal } from './login-refusal.ts';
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

  it('reviews read-only, printing the final message, on the review model', () => {
    expect(codex.reviewCommand('gpt-5.1-codex-max')).toBe(
      "codex exec --sandbox read-only -m 'gpt-5.1-codex-max'",
    );
    expect(codex.reviewCommand('')).toBe('codex exec --sandbox read-only');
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
      failure: null,
    });
  });

  it('reads activity and context from its event stream, and no cost', () => {
    const step = JSON.stringify({
      type: 'item.started',
      item: { id: 'i', type: 'command_execution', command: 'npm test' },
    });
    const turn = JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 900 } });

    expect(codex.parseLine(step)).toEqual({
      activity: 'Running npm test',
      contextSize: null,
      costUsd: null,
      failure: null,
    });
    expect(codex.parseLine(turn)).toEqual({
      activity: null,
      contextSize: 900,
      costUsd: null,
      failure: null,
    });
  });

  it('reports a failed turn', () => {
    const failed = JSON.stringify({ type: 'turn.failed', error: { message: 'boom' } });

    expect(codex.parseLine(failed).failure).toBe('boom');
  });

  it('leaves the model to its own config when none is set', () => {
    expect(codex.defaultModel).toBe('');
    expect(
      codex.headless({ prompt: 'x', model: '', settings: { extraArgs: [], config: {} } }).command,
    ).toBe('codex exec --json --dangerously-bypass-approvals-and-sandbox');
  });

  it('logs in with the file codex login writes, named with the plan it carries', () => {
    expect(codex.loginFiles).toEqual([
      {
        path: '.codex/auth.json',
        name: 'ChatGPT plan login',
        refreshedAt: authStamp,
        loginRefusal,
      },
    ]);
    expect(codex.loginFix('~/env')).toContain('codex login --device-auth');
  });

  it('reaches OpenAI and the ChatGPT plan login', () => {
    expect(codex.networkHosts('gpt-5.1-codex-max')).toEqual([
      'api.openai.com',
      'auth.openai.com',
      'chatgpt.com',
    ]);
  });

  it('needs no env of its own in a sandbox', () => {
    expect(codex.sandboxEnv('/p/tmp')).toEqual({});
  });

  it('logs in the same way on any model, and refuses none', () => {
    expect(codex.loginKeysFor('gpt-5.1-codex-max')).toEqual(codex.loginKeys);
    expect(codex.modelRefusal('anything')).toBeNull();
  });

  it('logs in with an OpenAI API key', () => {
    expect(codex.loginKeys).toEqual(['OPENAI_API_KEY']);
    expect(codex.hasLogin({ OPENAI_API_KEY: 'x' })).toBe(true);
    expect(codex.hasLogin({ OPENAI_API_KEY: '' })).toBe(false);
    expect(codex.hasLogin({ CLAUDE_CODE_OAUTH_TOKEN: 'x' })).toBe(false);
  });
});
