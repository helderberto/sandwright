import type { MachineConfig } from '#/config';
import { agentOf } from './agent-of.ts';
import type { DoctorDeps } from './types.ts';

const machine = (defaults: MachineConfig['defaults']) => ({
  found: true,
  config: { defaults },
  error: null,
});

// agentOf reads only the project config: the rest of doctor's deps go unused.
const deps = { loadProjectConfig: async () => null } as unknown as DoctorDeps;

describe('agentOf', () => {
  it('takes the first of agents when no agent is set', async () => {
    const { agent } = await agentOf({ deps, repo: null, machine: machine({ agents: ['codex'] }) });

    expect(agent.name).toBe('codex');
  });

  it('lets agent beat the first of agents', async () => {
    const found = await agentOf({
      deps,
      repo: null,
      machine: machine({ agent: 'claude-code', agents: ['codex', 'claude-code'] }),
    });

    expect(found.agent.name).toBe('claude-code');
  });
});
