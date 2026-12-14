import { DEFAULT_SETTINGS } from '#/shared';
import { parseCount, parsePositive } from './parse-fields.ts';
import type { SettingDef } from './settings-schema.ts';

export const AGENT_SETTINGS: readonly SettingDef[] = [
  {
    key: 'agent.maxTurns',
    kind: 'number',
    default: DEFAULT_SETTINGS.agent.maxTurns,
    description:
      "Most turns an agent takes in one pass, passed to agents that cap them, such as Claude Code's `--max-turns`. A run that hits it stops",
    parse: parseCount,
  },
  {
    key: 'agent.maxBudgetUsd',
    kind: 'number',
    default: DEFAULT_SETTINGS.agent.maxBudgetUsd,
    description:
      "Most US dollars an agent spends in one pass, passed to agents that cap it, such as Claude Code's `--max-budget-usd`. A run that hits it stops",
    parse: parsePositive,
  },
];
