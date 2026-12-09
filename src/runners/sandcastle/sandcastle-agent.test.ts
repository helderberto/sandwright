import { claudeCode, codex, type Agent } from '#/agents';
import { sandcastleAgent } from './sandcastle-agent.ts';

const settings = { extraArgs: ['--plugin-dir', '/skills'], config: { permissions: {} } };

describe('sandcastleAgent', () => {
  it("starts claude-code with the command the agent's own adapter builds", () => {
    const provider = sandcastleAgent({ agent: claudeCode, model: 'claude-opus-5-5', settings });

    expect(
      provider.buildPrintCommand({ prompt: 'Fix it', dangerouslySkipPermissions: true }),
    ).toEqual(claudeCode.headless({ prompt: 'Fix it', model: 'claude-opus-5-5', settings }));
  });

  it('starts codex with its model and none of the Claude settings', () => {
    const provider = sandcastleAgent({ agent: codex, model: 'gpt-5.1-codex-max', settings });
    const { command, stdin } = provider.buildPrintCommand({
      prompt: 'Fix it',
      dangerouslySkipPermissions: true,
    });

    expect(command).toContain(
      "codex exec --json --dangerously-bypass-approvals-and-sandbox -m 'gpt-5.1-codex-max'",
    );
    expect(command).not.toContain('plugin-dir');
    expect(stdin).toBe('Fix it');
  });

  it('starts codex without a model flag when none is set', () => {
    const provider = sandcastleAgent({ agent: codex, model: '', settings });
    const { command } = provider.buildPrintCommand({
      prompt: 'Fix it',
      dangerouslySkipPermissions: true,
    });

    expect(command).toBe('codex exec --json --dangerously-bypass-approvals-and-sandbox');
  });

  it('refuses an agent Sandcastle has no provider for', () => {
    const other: Agent = { ...claudeCode, name: 'other' };

    expect(() => sandcastleAgent({ agent: other, model: 'm', settings })).toThrow(
      'Sandcastle has no provider for the agent other',
    );
  });
});
