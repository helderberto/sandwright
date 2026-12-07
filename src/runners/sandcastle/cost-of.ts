import type { AgentStreamEvent } from '@ai-hero/sandcastle';
import { isObject, parseLine } from './context-size.ts';

// One agent iteration's cost in US dollars at list price, from Claude Code's result line.
export const costOf = (line: string): number | null => {
  const event = parseLine(line);
  return isObject(event) && event.type === 'result' && typeof event.total_cost_usd === 'number'
    ? event.total_cost_usd
    : null;
};

// Sums a pass's cost from the agent's stream. Null when no iteration reported one.
export const costWatch = () => {
  const state = new Map<'total', number>();
  const read = (event: AgentStreamEvent) => {
    const cost = event.type === 'raw' ? costOf(event.line) : null;
    if (cost !== null) {
      state.set('total', (state.get('total') ?? 0) + cost);
    }
  };
  return { read, total: () => state.get('total') ?? null };
};
