import type { RunNote } from '#/shared';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parseNote = (value: unknown): RunNote | null =>
  isObject(value) && typeof value.text === 'string' && typeof value.addedAt === 'string'
    ? {
        text: value.text,
        addedAt: value.addedAt,
        ...(typeof value.from === 'string' ? { from: value.from } : {}),
      }
    : null;
