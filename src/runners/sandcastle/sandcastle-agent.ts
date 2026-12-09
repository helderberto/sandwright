import { claudeCode as sandcastleClaudeCode, codex as sandcastleCodex } from '@ai-hero/sandcastle';
import { claudeCode, codex, type Agent, type AgentSettings } from '#/agents';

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
  if (agent.name === claudeCode.name) {
    return sandcastleClaudeCode(model, {
      extraArgs: [...settings.extraArgs],
      config: settings.config,
    });
  }
  // The settings are Claude's: Codex gets the model alone.
  if (agent.name === codex.name) {
    const provider = sandcastleCodex(model);
    // Sandcastle always passes -m: with no model, drop it so Codex reads its own config.
    return model === ''
      ? {
          ...provider,
          buildPrintCommand: (options: Parameters<typeof provider.buildPrintCommand>[0]) => {
            const built = provider.buildPrintCommand(options);
            return { ...built, command: built.command.replace(" -m ''", '') };
          },
        }
      : provider;
  }
  throw new Error(`Sandcastle has no provider for the agent ${agent.name}`);
};
