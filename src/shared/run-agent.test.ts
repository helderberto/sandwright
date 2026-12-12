import { agentModel, runAgent } from './run-agent.ts';

describe('runAgent', () => {
  it('is the agent the run recorded', () => {
    expect(runAgent({ agent: 'codex' })).toBe('codex');
  });

  it('is Claude Code for a record from before agents were chosen', () => {
    expect(runAgent({ agent: null })).toBe('claude-code');
  });
});

describe('agentModel', () => {
  it('puts the agent before its model', () => {
    expect(agentModel({ agent: 'codex', model: 'gpt-5.1-codex-max' })).toBe(
      'codex · gpt-5.1-codex-max',
    );
  });

  it('names the agent alone when it runs its own default model', () => {
    expect(agentModel({ agent: 'codex', model: '' })).toBe('codex');
  });
});
