import { hookSettings } from '#/stop-hook';

interface AgentOptions {
  readonly extraArgs: readonly string[];
  readonly config: Readonly<Record<string, unknown>> & {
    readonly hooks?: Readonly<Record<string, unknown>>;
  };
}

// Sandcastle sends config to claude as --settings: the stop hook checks before the agent says done.
export const checkedAgentOptions = ({
  agent,
  hook,
}: {
  agent: AgentOptions;
  hook: { checks: readonly string[]; base: string };
}) => ({
  extraArgs: [...agent.extraArgs],
  config: {
    ...agent.config,
    hooks: { ...agent.config.hooks, ...hookSettings(hook).hooks },
  },
});
