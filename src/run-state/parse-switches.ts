import { AGENTS, type AgentName, type AgentSwitch } from '#/shared';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isAgent = (value: unknown): value is AgentName => AGENTS.some((agent) => agent === value);

const parseSwitch = (value: unknown): readonly AgentSwitch[] =>
  isObject(value) &&
  isAgent(value.from) &&
  isAgent(value.to) &&
  typeof value.reason === 'string' &&
  typeof value.at === 'string' &&
  typeof value.afterPass === 'number'
    ? [
        {
          from: value.from,
          to: value.to,
          reason: value.reason,
          at: value.at,
          afterPass: value.afterPass,
        },
      ]
    : [];

export const parseSwitches = (value: unknown): readonly AgentSwitch[] =>
  Array.isArray(value) ? value.flatMap(parseSwitch) : [];
