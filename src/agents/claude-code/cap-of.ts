import { isObject, parseLine } from './context-size.ts';

const CAPS: Readonly<Record<string, string>> = {
  error_max_turns: 'agent.maxTurns',
  error_max_budget_usd: 'agent.maxBudgetUsd',
};

// The setting whose cap Claude Code's result line says it hit. Null for any other line.
export const capOf = (line: string): string | null => {
  const event = parseLine(line);
  return isObject(event) && event.type === 'result' && typeof event.subtype === 'string'
    ? (CAPS[event.subtype] ?? null)
    : null;
};
