import { opencode } from './opencode.ts';

const MODEL = 'deepseek/deepseek-v4-pro';
const settings = { extraArgs: ['--plugin-dir', '/skills'], config: { permissions: {} } };

describe('opencode', () => {
  it('is named opencode, and the doctor checks its CLI', () => {
    expect(opencode.name).toBe('opencode');
    expect(opencode.cli).toEqual({
      bin: 'opencode',
      label: 'OpenCode',
      installFix: 'install OpenCode: npm install -g @opencode/cli (https://opencode.ai/docs/)',
    });
  });

  it('runs a DeepSeek model unless told otherwise', () => {
    expect(opencode.defaultModel).toBe(MODEL);
    expect(opencode.modelRefusal(opencode.defaultModel)).toBeNull();
  });

  it('starts headless with the prompt on stdin, JSON events, a private server and the model', () => {
    expect(opencode.headless({ prompt: 'Fix it', model: MODEL, settings })).toEqual({
      command: `opencode run --standalone --auto --archived --format json --model '${MODEL}'`,
      stdin: 'Fix it',
    });
  });

  it('runs a Qwen, Kimi or GLM model the same way', () => {
    const run = (model: string) => opencode.headless({ prompt: 'x', model, settings }).command;

    expect(run('alibaba/qwen3.7-plus')).toContain("--model 'alibaba/qwen3.7-plus'");
    expect(run('moonshotai/kimi-k3')).toContain("--model 'moonshotai/kimi-k3'");
    expect(run('zai/glm-5.4')).toContain("--model 'zai/glm-5.4'");
  });

  it('leaves Claude settings out of the command', () => {
    const { command } = opencode.headless({ prompt: 'x', model: MODEL, settings });

    expect(command).not.toContain('plugin-dir');
    expect(command).not.toContain('permissions');
  });

  it('quotes a model so it cannot end the command', () => {
    expect(opencode.reviewCommand("deepseek/x'; rm -rf ~; '")).toContain(
      String.raw`--model 'deepseek/x'\''; rm -rf ~; '\'''`,
    );
  });

  it('reviews as plain text, with every tool denied', () => {
    const command = opencode.reviewCommand(MODEL);

    expect(command).toBe(
      `OPENCODE_CONFIG_CONTENT='{"permissions":[{"action":"*","resource":"*","effect":"deny"}]}' opencode run --standalone --archived --model '${MODEL}'`,
    );
    expect(command).not.toContain('--auto');
    expect(command).not.toContain('--format');
  });

  it('reads activity, context and cost from its event stream', () => {
    const step = JSON.stringify({
      type: 'step_finish',
      part: {
        type: 'step-finish',
        cost: 0.02,
        tokens: { input: 10, cache: { read: 90, write: 0 } },
      },
    });
    const failed = JSON.stringify({ type: 'error', error: { message: 'boom' } });

    expect(opencode.parseLine(step)).toEqual({
      activity: null,
      contextSize: 100,
      costUsd: 0.02,
      failure: null,
      capped: null,
    });
    expect(opencode.parseLine(failed)).toEqual({
      activity: null,
      contextSize: null,
      costUsd: null,
      failure: 'boom',
      capped: null,
    });
    expect(opencode.parseLine('plain text')).toEqual({
      activity: null,
      contextSize: null,
      costUsd: null,
      failure: null,
      capped: null,
    });
  });

  it('keeps no session: OpenCode holds them all in one database, with no file per session', async () => {
    await expect(
      opencode.keepSession({ sessionId: 'ses_1', worktree: '/w', from: '/a', to: '/b' }),
    ).resolves.toBeUndefined();
  });

  it('reaches the API host of the model provider and no other', () => {
    expect(opencode.networkHosts(MODEL)).toEqual(['api.deepseek.com']);
    expect(opencode.networkHosts('moonshotai/kimi-k3')).toEqual(['api.moonshot.ai']);
    expect(opencode.networkHosts('alibaba/qwen3.7-plus')).toEqual(['dashscope-intl.aliyuncs.com']);
    expect(opencode.networkHosts('zai/glm-5.4')).toEqual(['api.z.ai']);
  });

  it('refuses a provider it has no host for', () => {
    expect(() => opencode.networkHosts('openai/gpt-5')).toThrow(/not supported/);
    expect(opencode.modelRefusal('openai/gpt-5')).toContain('deepseek');
  });

  it('turns off what would call out: the update check and the model catalog fetch', () => {
    expect(opencode.sandboxEnv('/p/tmp')).toEqual({
      OPENCODE_DISABLE_AUTOUPDATE: '1',
      OPENCODE_DISABLE_MODELS_FETCH: '1',
    });
  });

  it('logs in with the key of the provider of the model', () => {
    expect(opencode.loginKeysFor(MODEL)).toEqual(['DEEPSEEK_API_KEY']);
    expect(opencode.loginKeysFor('moonshotai/kimi-k3')).toEqual(['MOONSHOT_API_KEY']);
    expect(opencode.loginKeysFor('zai/glm-5.4')).toEqual(['ZHIPU_API_KEY']);
    expect(opencode.loginKeysFor('alibaba/qwen3.7-plus')).toEqual(['DASHSCOPE_API_KEY']);
  });

  it('masks the key of every provider, and has no login file', () => {
    expect(opencode.loginKeys).toEqual([
      'DEEPSEEK_API_KEY',
      'DASHSCOPE_API_KEY',
      'MOONSHOT_API_KEY',
      'ZHIPU_API_KEY',
    ]);
    expect(opencode.loginFiles).toEqual([]);
  });

  it('tells a person which key goes in the env file, never a value', () => {
    const fix = opencode.loginFix('~/.config/sandwright/env');

    expect(fix).toContain('DEEPSEEK_API_KEY for deepseek');
    expect(fix).toContain('MOONSHOT_API_KEY for moonshotai and moonshotai-cn');
    expect(fix).toContain('~/.config/sandwright/env');
    expect(fix).toContain('chmod 600');
  });
});
