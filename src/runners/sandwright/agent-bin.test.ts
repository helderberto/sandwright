import { agentNamed } from '#/agents';
import { agentBinOf } from './agent-bin.ts';

describe('agentBinOf', () => {
  it("is the first word of the agent's command", () => {
    const { command } = agentNamed('codex').headless({
      prompt: '',
      model: 'm',
      settings: { extraArgs: [], config: {} },
    });

    expect(agentBinOf({ agent: 'codex', model: 'm' })).toBe(command.split(' ')[0]);
  });
});
