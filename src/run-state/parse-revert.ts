import type { RunRevert } from '#/shared';

export const parseRevert = (value: unknown): RunRevert | null => {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const { url, reason, at } = value as Record<string, unknown>;
  return typeof url === 'string' && typeof reason === 'string' && typeof at === 'string'
    ? { url, reason, at }
    : null;
};
