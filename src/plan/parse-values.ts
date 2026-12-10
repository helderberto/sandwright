import { DURATION_UNITS } from './constants.ts';
import { AGENTS, REMOVED_SANDBOXES, SANDBOXES, type AgentName, type SandboxKind } from '#/shared';

export const parseDuration = (text: string) => {
  const match = text.match(/^(\d+)([hms])$/);
  if (!match) {
    throw new Error(`Invalid duration "${text}": use a number with h, m or s, like 2h`);
  }
  return Number(match[1]) * DURATION_UNITS[match[2] as keyof typeof DURATION_UNITS];
};

export const parseBudget = (text: string) => (text === 'none' ? null : parseDuration(text));

const isSandbox = (value: unknown): value is SandboxKind =>
  SANDBOXES.some((sandbox) => sandbox === value);

export const parseSandbox = ({ label, value }: { label: string; value: unknown }): SandboxKind => {
  if (REMOVED_SANDBOXES.some((removed) => removed === value)) {
    throw new Error(
      `${label} "${String(value)}" is a removed sandbox: delete the setting, since sandwright's own sandbox is the only one`,
    );
  }
  if (!isSandbox(value)) {
    throw new Error(`${label} must be ${SANDBOXES.join(', ')}, its own and only sandbox`);
  }
  return value;
};

const isAgent = (value: unknown): value is AgentName => AGENTS.some((agent) => agent === value);

export const parseAgent = ({ label, value }: { label: string; value: unknown }): AgentName => {
  if (!isAgent(value)) {
    throw new Error(`${label} must be one of ${AGENTS.join(', ')}`);
  }
  return value;
};

export const parsePositiveInt = ({ label, value }: { label: string; value: string }) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`${label} needs a whole number of 1 or more, got "${value}"`);
  }
  return n;
};
