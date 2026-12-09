import type { FailFirstResult, RunResume, Usage } from '#/shared';

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const parseResume = (value: unknown): RunResume | null =>
  isObject(value) && isNumber(value.count) && isNumber(value.gapMs)
    ? { count: value.count, gapMs: value.gapMs }
    : null;

export const parseUsage = (value: unknown): Usage | null =>
  isObject(value) && isNumber(value.inputTokens) && isNumber(value.outputTokens)
    ? { inputTokens: value.inputTokens, outputTokens: value.outputTokens }
    : null;

export const parseFailFirst = (value: unknown): FailFirstResult | null =>
  isObject(value) && isNumber(value.failed) && isNumber(value.total)
    ? { failed: value.failed, total: value.total }
    : null;
