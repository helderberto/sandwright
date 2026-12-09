import { isObject, parseLine } from './context-size.ts';

// One agent iteration's cost in US dollars at list price, from Claude Code's result line.
export const costOf = (line: string): number | null => {
  const event = parseLine(line);
  return isObject(event) && event.type === 'result' && typeof event.total_cost_usd === 'number'
    ? event.total_cost_usd
    : null;
};
