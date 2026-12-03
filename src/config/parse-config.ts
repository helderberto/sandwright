import { parseBudget, parseSandbox } from '#plan';
import type { RunDefaults } from '#shared';
import {
  ACCESS_KEY_PATTERN,
  MACHINE_FILE,
  PROJECT_FILE,
  TOKEN_VALUE_PATTERN,
} from './constants.js';
import type { MachineConfig, ProjectConfig } from './types.js';

type Raw = Record<string, unknown>;

const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asRecord = ({ file, path, value }: { file: string; path: string; value: unknown }): Raw => {
  if (value === undefined) {
    return {};
  }
  if (!isRecord(value)) {
    throw new Error(`${file}: ${path || 'the file'} must be an object`);
  }
  return value;
};

const rejectUnknownKeys = ({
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

const parseString = ({ file, path, value }: { file: string; path: string; value: unknown }) => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${file}: ${path} must be a non-empty string`);
  }
  return value;
};

const parseCount = ({ file, path, value }: { file: string; path: string; value: unknown }) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new Error(`${file}: ${path} must be a whole number of 1 or more`);
  }
  return value;
};

const DEFAULT_KEYS = ['parallel', 'budget', 'iterations', 'model'] as const;

const parseDefaults = ({ file, value }: { file: string; value: unknown }): Partial<RunDefaults> => {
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
  };
};

const rejectAccessWidening = (value: unknown) => {
  if (typeof value === 'string' && TOKEN_VALUE_PATTERN.test(value)) {
    throw new Error(
      `${PROJECT_FILE}: a value looks like a token. Keep secrets in ~/.config/sandwright/env`,
    );
  }
  if (Array.isArray(value)) {
    value.forEach(rejectAccessWidening);
    return;
  }
  if (!isRecord(value)) {
    return;
  }
  for (const [key, inner] of Object.entries(value)) {
    if (ACCESS_KEY_PATTERN.test(key)) {
      throw new Error(`${PROJECT_FILE} must not hold secrets, env or mounts: "${key}"`);
    }
    rejectAccessWidening(inner);
  }
};

export const parseMachineConfig = (value: unknown): MachineConfig => {
  const raw = asRecord({ file: MACHINE_FILE, path: '', value });
  rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: ['skillsDir', 'sandbox', 'defaults'] });
  return {
    ...(raw.skillsDir === undefined
      ? {}
      : {
          skillsDir: parseString({ file: MACHINE_FILE, path: 'skillsDir', value: raw.skillsDir }),
        }),
    defaults: {
      ...parseDefaults({ file: MACHINE_FILE, value: raw.defaults }),
      ...(raw.sandbox === undefined
        ? {}
        : { sandbox: parseSandbox({ label: `${MACHINE_FILE}: sandbox`, value: raw.sandbox }) }),
    },
  };
};

export const parseProjectConfig = (value: unknown): ProjectConfig => {
  rejectAccessWidening(value);
  const raw = asRecord({ file: PROJECT_FILE, path: '', value });
  rejectUnknownKeys({ file: PROJECT_FILE, raw, allowed: ['setup', 'defaults'] });
  const setup = raw.setup ?? [];
  if (!Array.isArray(setup)) {
    throw new Error(`${PROJECT_FILE}: setup must be a list of commands`);
  }
  return {
    setup: setup.map((command, i) =>
      parseString({ file: PROJECT_FILE, path: `setup[${i}]`, value: command }),
    ),
    defaults: parseDefaults({ file: PROJECT_FILE, value: raw.defaults }),
  };
};
