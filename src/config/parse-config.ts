import { parseBudget, parseContextLimit, parseSandbox } from '#/plan';
import type { RunDefaults } from '#/shared';
import { MACHINE_FILE } from './constants.ts';
import type { MachineConfig } from './types.ts';

type Raw = Record<string, unknown>;

export const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const asRecord = ({
  file,
  path,
  value,
}: {
  file: string;
  path: string;
  value: unknown;
}): Raw => {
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

export const parseString = ({
  file,
  path,
  value,
}: {
  file: string;
  path: string;
  value: unknown;
}) => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${file}: ${path} must be a non-empty string`);
  }
  return value;
};

export const parseBoolean = ({
  file,
  path,
  value,
}: {
  file: string;
  path: string;
  value: unknown;
}) => {
  if (typeof value !== 'boolean') {
    throw new Error(`${file}: ${path} must be true or false`);
  }
  return value;
};

const parseCount = ({ file, path, value }: { file: string; path: string; value: unknown }) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new Error(`${file}: ${path} must be a whole number of 1 or more`);
  }
  return value;
};

const DEFAULT_KEYS = [
  'parallel',
  'budget',
  'iterations',
  'model',
  'merge',
  'review',
  'reviewModel',
  'contextLimit',
] as const;

export const parseDefaults = ({
  file,
  value,
}: {
  file: string;
  value: unknown;
}): Partial<RunDefaults> => {
  const raw = asRecord({ file, path: 'defaults', value });
  rejectUnknownKeys({ file, raw, allowed: DEFAULT_KEYS });
  return {
    ...(raw.parallel === undefined
      ? {}
      : { parallel: parseCount({ file, path: 'defaults.parallel', value: raw.parallel }) }),
    ...(raw.budget === undefined
      ? {}
      : {
          budgetMs: parseBudget(parseString({ file, path: 'defaults.budget', value: raw.budget })),
        }),
    ...(raw.iterations === undefined
      ? {}
      : {
          maxIterations: parseCount({ file, path: 'defaults.iterations', value: raw.iterations }),
        }),
    ...(raw.model === undefined
      ? {}
      : { model: parseString({ file, path: 'defaults.model', value: raw.model }) }),
    ...(raw.merge === undefined
      ? {}
      : { merge: parseBoolean({ file, path: 'defaults.merge', value: raw.merge }) }),
    ...(raw.review === undefined
      ? {}
      : { review: parseBoolean({ file, path: 'defaults.review', value: raw.review }) }),
    ...(raw.reviewModel === undefined
      ? {}
      : {
          reviewModel: parseString({ file, path: 'defaults.reviewModel', value: raw.reviewModel }),
        }),
    ...(raw.contextLimit === undefined
      ? {}
      : {
          contextLimit: parseContextLimit({
            label: `${file}: defaults.contextLimit`,
            value: raw.contextLimit,
          }),
        }),
  };
};

const MACHINE_KEYS = ['skillsDir', 'sandbox', 'keepAwake', 'maxAgents', 'defaults'] as const;

export const parseMachineConfig = (value: unknown): MachineConfig => {
  const raw = asRecord({ file: MACHINE_FILE, path: '', value });
  rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: MACHINE_KEYS });
  return {
    ...(raw.skillsDir === undefined
      ? {}
      : {
          skillsDir: parseString({ file: MACHINE_FILE, path: 'skillsDir', value: raw.skillsDir }),
        }),
    ...(raw.keepAwake === undefined
      ? {}
      : {
          keepAwake: parseBoolean({ file: MACHINE_FILE, path: 'keepAwake', value: raw.keepAwake }),
        }),
    ...(raw.maxAgents === undefined
      ? {}
      : {
          maxAgents: parseCount({ file: MACHINE_FILE, path: 'maxAgents', value: raw.maxAgents }),
        }),
    defaults: {
      ...parseDefaults({ file: MACHINE_FILE, value: raw.defaults }),
      ...(raw.sandbox === undefined
        ? {}
        : { sandbox: parseSandbox({ label: `${MACHINE_FILE}: sandbox`, value: raw.sandbox }) }),
    },
  };
};
