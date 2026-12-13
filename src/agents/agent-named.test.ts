import { agentNamed } from './agent-named.ts';

describe('agentNamed', () => {
  it('finds each supported agent by name', () => {
    expect(agentNamed('claude-code').name).toBe('claude-code');
    expect(agentNamed('codex').name).toBe('codex');
    expect(agentNamed('opencode').name).toBe('opencode');
  });

  it('gives each agent its own default model', () => {
    expect(agentNamed('claude-code').defaultModel).toBe('claude-opus-5-5');
    expect(agentNamed('codex').defaultModel).not.toBe('claude-opus-5-5');
    expect(agentNamed('opencode').defaultModel).toBe('deepseek/deepseek-v4-pro');
  });

  it('tells a person how to log in to each agent', () => {
    expect(agentNamed('claude-code').loginFix('~/env')).toContain('claude setup-token');
    expect(agentNamed('codex').loginFix('~/env')).toContain('OPENAI_API_KEY=<key> in ~/env');
    expect(agentNamed('opencode').loginFix('~/env')).toContain('DEEPSEEK_API_KEY for deepseek');
  });
});
