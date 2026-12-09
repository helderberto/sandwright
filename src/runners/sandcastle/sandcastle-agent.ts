import { claudeCode as sandcastleClaudeCode } from '@ai-hero/sandcastle';
import { claudeCode, type Agent, type AgentSettings } from '#/agents';

// Sandcastle runs the agents it ships a provider for. A new agent's provider joins this list.
export const sandcastleAgent = ({
  agent,
  model,
  settings,
}: {
  agent: Agent;
  model: string;
  settings: AgentSettings;
}) => {
  if (agent.name !== claudeCode.name) {
    throw new Error(`Sandcastle has no provider for the agent ${agent.name}`);
  }
  return sandcastleClaudeCode(model, {
    extraArgs: [...settings.extraArgs],
    config: settings.config,
  });
};
