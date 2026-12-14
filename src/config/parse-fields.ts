import { isAbsolute } from 'node:path';

type Raw = Record<string, unknown>;

interface Field {
  readonly file: string;
  readonly path: string;
  readonly value: unknown;
}

export const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const asRecord = ({ file, path, value }: Field): Raw => {
  if (value === undefined) {
    return {};
  }
  if (!isRecord(value)) {
    throw new Error(`${file}: ${path || 'the file'} must be an object`);
  }
  return value;
};

export const rejectUnknownKeys = ({
  file,
  raw,
  allowed,
}: {
  file: string;
  raw: Raw;
  allowed: readonly string[];
}) => {
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) {
      throw new Error(`${file}: unknown key "${key}"`);
    }
  }
};

export const parseString = ({ file, path, value }: Field) => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${file}: ${path} must be a non-empty string`);
  }
  return value;
};

export const requireList = ({ file, path, value }: Field): readonly unknown[] => {
  if (!Array.isArray(value)) {
    throw new Error(`${file}: ${path} must be a list`);
  }
  return value;
};

export const parseList = ({ file, path, value }: Field): readonly string[] =>
  requireList({ file, path, value }).map((item, i) =>
    parseString({ file, path: `${path}[${i}]`, value: item }),
  );

export const parseBoolean = ({ file, path, value }: Field) => {
  if (typeof value !== 'boolean') {
    throw new Error(`${file}: ${path} must be true or false`);
  }
  return value;
};

export const parsePositive = ({ file, path, value }: Field) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${file}: ${path} must be a number above 0`);
  }
  return value;
};

export const parseCount = ({ file, path, value }: Field) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new Error(`${file}: ${path} must be a whole number of 1 or more`);
  }
  return value;
};

export const isInsideRepo = (path: string) =>
  !isAbsolute(path) && !path.startsWith('~') && !path.split(/[\\/]/).includes('..');
