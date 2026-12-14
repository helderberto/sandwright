import type { AgentEvent, AgentLine } from '#/agents';

// Follows the agent's stream for the cap it says it hit.
export const capWatch = (parse: (line: string) => AgentLine) => {
  const state = new Map<'hit', { cap: string; iteration: number }>();
  const read = (event: AgentEvent) => {
    const capped = event.type === 'raw' ? parse(event.line).capped : null;
    if (capped !== null) {
      state.set('hit', { cap: capped, iteration: event.iteration });
    }
  };
  return { read, hit: () => state.get('hit') ?? null };
};
