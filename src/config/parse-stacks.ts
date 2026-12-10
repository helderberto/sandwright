import type { Stack } from '#/shared';
import { boxRelativeRefusal, toolchainPathRefusal } from '#/stacks';
import { asRecord, isRecord, parseString, rejectUnknownKeys } from './parse-fields.ts';

interface Field {
  readonly file: string;
  readonly path: string;
  readonly value: unknown;
}

const KEYS = [
  'name',
  'markers',
  'setup',
  'checks',
  'cache',
  'env',
  'toolchainPaths',
  'toolchainEnv',
  'requires',
  'installHint',
];

const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

const parseList = ({ file, path, value }: Field) => {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new Error(`${file}: ${path} must be a list`);
  }
  return value.map((item, i) => parseString({ file, path: `${path}[${i}]`, value: item }));
};

const parseMarkers = ({ file, path, value }: Field) => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${file}: ${path} must be a non-empty list of file names`);
  }
  return parseList({ file, path, value }).map((marker, i) => {
    if (marker.includes('/')) {
      throw new Error(`${file}: ${path}[${i}] must be a file name or glob, not a path`);
    }
    return marker;
  });
};

const parseMap = ({
  file,
  path,
  value,
  check,
}: Field & { check: (input: { name: string; value: string }) => void }) =>
  Object.fromEntries(
    Object.entries(asRecord({ file, path, value })).map(([name, item]) => {
      if (!ENV_NAME.test(name)) {
        throw new Error(`${file}: ${path} has an env name "${name}" that is no env var`);
      }
      const text = parseString({ file, path: `${path}.${name}`, value: item });
      check({ name, value: text });
      return [name, text];
    }),
  );

const parseCache = ({ file, path, value }: Field) =>
  parseMap({
    file,
    path,
    value,
    check: ({ name, value: folder }) => {
      const refusal = boxRelativeRefusal(folder);
      if (refusal !== null) {
        throw new Error(`${file}: ${path}.${name}: ${refusal}`);
      }
    },
  });

const parseToolchainPaths = ({ file, path, value }: Field) =>
  parseList({ file, path, value }).map((item, i) => {
    const refusal = toolchainPathRefusal(item);
    if (refusal !== null) {
      throw new Error(`${file}: ${path}[${i}]: ${refusal}`);
    }
    return item;
  });

const parseStack = ({ file, path, value }: Field): Stack => {
  if (!isRecord(value)) {
    throw new Error(`${file}: ${path} must be an object`);
  }
  rejectUnknownKeys({ file, raw: value, allowed: KEYS });
  const toolchainPaths = parseToolchainPaths({
    file,
    path: `${path}.toolchainPaths`,
    value: value.toolchainPaths,
  });
  return {
    name: parseString({ file, path: `${path}.name`, value: value.name }),
    markers: parseMarkers({ file, path: `${path}.markers`, value: value.markers }),
    setup: parseList({ file, path: `${path}.setup`, value: value.setup }),
    checks: parseList({ file, path: `${path}.checks`, value: value.checks }),
    cache: parseCache({ file, path: `${path}.cache`, value: value.cache }),
    env: parseMap({ file, path: `${path}.env`, value: value.env, check: () => {} }),
    toolchainPaths,
    toolchainEnv: parseMap({
      file,
      path: `${path}.toolchainEnv`,
      value: value.toolchainEnv,
      check: ({ name, value: folder }) => {
        if (!toolchainPaths.some((entry) => entry === folder || entry.startsWith(`${folder}/`))) {
          throw new Error(
            `${file}: ${path}.toolchainEnv.${name} must be a toolchain path or hold one`,
          );
        }
      },
    }),
    requires: parseList({ file, path: `${path}.requires`, value: value.requires }),
    installHint:
      value.installHint === undefined
        ? ''
        : parseString({ file, path: `${path}.installHint`, value: value.installHint }),
  };
};

// Reads a config's stacks: each in the shape of a built-in one, caches inside the box home and
// toolchain paths off the home's secrets.
export const parseStacks = ({ file, path, value }: Field): readonly Stack[] => {
  if (!Array.isArray(value)) {
    throw new Error(`${file}: ${path} must be a list`);
  }
  return value.reduce<readonly Stack[]>((stacks, item, i) => {
    const stack = parseStack({ file, path: `${path}[${i}]`, value: item });
    if (stacks.some(({ name }) => name === stack.name)) {
      throw new Error(`${file}: ${path}[${i}].name "${stack.name}" is already used`);
    }
    return [...stacks, stack];
  }, []);
};
