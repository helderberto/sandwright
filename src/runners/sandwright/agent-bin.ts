import { agentNamed } from '#/agents';
import type { AgentModel } from '#/shared';

// The executable an agent runs on a model, as the sandbox must find it on its PATH.
export const agentBinOf = ({ agent, model }: AgentModel) =>
  agentNamed(agent)
    .headless({ prompt: '', model, settings: { extraArgs: [], config: {} } })
    .command.split(' ')[0] ?? '';
