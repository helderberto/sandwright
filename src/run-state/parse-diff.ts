import type { DiffFile, RunDiff } from '#/shared';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

const parseFile = (value: unknown): readonly DiffFile[] =>
  isObject(value) &&
  typeof value.path === 'string' &&
  isCount(value.added) &&
  isCount(value.removed)
    ? [{ path: value.path, added: value.added, removed: value.removed }]
    : [];

export const parseDiff = (value: unknown): RunDiff | null =>
  isObject(value) &&
  Array.isArray(value.files) &&
  isCount(value.added) &&
  isCount(value.removed) &&
  (value.compareUrl === null || typeof value.compareUrl === 'string')
    ? {
        files: value.files.flatMap(parseFile),
        added: value.added,
        removed: value.removed,
        compareUrl: value.compareUrl,
      }
    : null;
