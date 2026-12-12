import type { AgentName, Fallback, FallbackDefaults } from '#/shared';
import { DEFAULT_FALLBACK_AFTER_MS } from './constants.ts';

// The chain a run hands over along: the run's agent, then the rest of agents in order.
// Undefined when it names no other agent.
export const resolveFallback = ({
  agent,
  chosen,
}: {
  agent: AgentName;
  chosen: FallbackDefaults;
}): Fallback | undefined => {
  const rest = (chosen.agents ?? []).filter((other) => other !== agent);
  if (rest.length === 0) {
    return undefined;
  }
  return {
    agents: [agent, ...rest],
    afterMs: chosen.fallbackAfterMs ?? DEFAULT_FALLBACK_AFTER_MS,
    onBlocked: chosen.fallbackOnBlocked ?? false,
  };
};
