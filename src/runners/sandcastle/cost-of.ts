import { costOf, type AgentEvent } from '#/agents';

// Sums a pass's cost from the agent's stream. Null when no iteration reported one.
export const costWatch = () => {
  const state = new Map<'total', number>();
  const read = (event: AgentEvent) => {
    const cost = event.type === 'raw' ? costOf(event.line) : null;
    if (cost !== null) {
      state.set('total', (state.get('total') ?? 0) + cost);
    }
  };
  return { read, total: () => state.get('total') ?? null };
};
