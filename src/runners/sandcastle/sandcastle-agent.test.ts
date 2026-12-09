import { claudeCode, type Agent } from '#/agents';
import { sandcastleAgent } from './sandcastle-agent.ts';

const settings = { extraArgs: ['--plugin-dir', '/skills'], config: { permissions: {} } };

describe('sandcastleAgent', () => {
  it("starts claude-code with the command the agent's own adapter builds", () => {
    const provider = sandcastleAgent({ agent: claudeCode, model: 'claude-opus-5-5', settings });

    expect(
      provider.buildPrintCommand({ prompt: 'Fix it', dangerouslySkipPermissions: true }),
    ).toEqual(claudeCode.headless({ prompt: 'Fix it', model: 'claude-opus-5-5', settings }));
  });

  it('refuses an agent Sandcastle has no provider for', () => {
    const other: Agent = { ...claudeCode, name: 'other' };

    expect(() => sandcastleAgent({ agent: other, model: 'm', settings })).toThrow(
      'Sandcastle has no provider for the agent other',
    );
  });
});
