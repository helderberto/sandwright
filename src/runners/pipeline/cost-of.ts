import type { AgentEvent, AgentLine } from '#/agents';

// Sums a pass's cost from the agent's stream. Null when no iteration reported one.
export const costWatch = (parse: (line: string) => AgentLine) => {
  const state = new Map<'total', number>();
  const read = (event: AgentEvent) => {
    const cost = event.type === 'raw' ? parse(event.line).costUsd : null;
    if (cost !== null) {
      state.set('total', (state.get('total') ?? 0) + cost);
    }
  };
  return { read, total: () => state.get('total') ?? null };
};
