import type { RunMainCheck } from '#/shared';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOrNull = (value: unknown) => (typeof value === 'string' ? value : null);

export const parseMainCheck = (value: unknown): RunMainCheck | null =>
  isObject(value) && typeof value.passed === 'boolean'
    ? {
        passed: value.passed,
        failed: textOrNull(value.failed),
        revert: textOrNull(value.revert),
        held: value.held === 'person' || value.held === 'red' ? value.held : null,
      }
    : null;
