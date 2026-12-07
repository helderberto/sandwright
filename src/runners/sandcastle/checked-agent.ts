import { sessionHooks, type Section } from '#/session-hook';
import { HANDOFF_NOTE } from '#/shared';
import { hookSettings } from '#/stop-hook';

interface AgentOptions {
  readonly extraArgs: readonly string[];
  readonly config: Readonly<Record<string, unknown>> & {
    readonly hooks?: Readonly<Record<string, unknown>>;
  };
}

// Sandcastle sends config to claude as --settings: the stop hook checks before the agent says done,
// and the session hooks keep the run's context and note across a start or a compaction.
export const checkedAgentOptions = ({
  agent,
  hook,
}: {
  agent: AgentOptions;
  hook: { checks: readonly string[]; base: string; sections: readonly Section[] };
}) => ({
  extraArgs: [...agent.extraArgs],
  config: {
    ...agent.config,
    hooks: {
      ...agent.config.hooks,
      ...hookSettings({ checks: hook.checks, base: hook.base }).hooks,
      ...sessionHooks({ note: HANDOFF_NOTE, base: hook.base, sections: hook.sections }),
    },
  },
});
