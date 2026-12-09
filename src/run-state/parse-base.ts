import type { RunBase } from '#/shared';

export const parseBase = (value: unknown): RunBase | null =>
  typeof value === 'object' &&
  value !== null &&
  'branch' in value &&
  'sha' in value &&
  typeof value.branch === 'string' &&
  typeof value.sha === 'string'
    ? { branch: value.branch, sha: value.sha }
    : null;
