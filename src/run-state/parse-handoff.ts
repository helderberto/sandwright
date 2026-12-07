import type { FailedCheckOutput, RunHandoff } from '#/shared';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseFailedCheck = (value: unknown): FailedCheckOutput | null =>
  isObject(value) && typeof value.command === 'string' && typeof value.output === 'string'
    ? { command: value.command, output: value.output }
    : null;

export const parseHandoff = (value: unknown): RunHandoff | null =>
  isObject(value) && typeof value.note === 'string'
    ? { note: value.note, failedCheck: parseFailedCheck(value.failedCheck) }
    : null;
