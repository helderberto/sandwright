import { AGENTS, type AgentChoice, type Route } from '#/shared';
import { isRecord, parseString, rejectUnknownKeys, requireList } from './parse-fields.ts';

interface Field {
  readonly file: string;
  readonly path: string;
  readonly value: unknown;
}

const asObject = ({ file, path, value }: Field) => {
  if (!isRecord(value)) {
    throw new Error(`${file}: ${path} must be an object`);
  }
  return value;
};

const parseChoice = ({ file, path, value }: Field): AgentChoice => {
  const raw = asObject({ file, path, value });
  const { agent, model } = raw;
  const named = AGENTS.find((name) => name === agent);
  if (agent !== undefined && named === undefined) {
    throw new Error(`${file}: ${path}.agent must be one of ${AGENTS.join(', ')}`);
  }
  if (agent === undefined && model === undefined) {
    throw new Error(`${file}: ${path} needs an agent or a model`);
  }
  return {
    ...(named === undefined ? {} : { agent: named }),
    ...(model === undefined
      ? {}
      : { model: parseString({ file, path: `${path}.model`, value: model }) }),
  };
};

const parseRoute = ({ file, path, value }: Field): Route => {
  const raw = asObject({ file, path, value });
  rejectUnknownKeys({ file, raw, allowed: ['label', 'size', 'agent', 'model'] });
  if (raw.label === undefined && raw.size === undefined) {
    throw new Error(`${file}: ${path} needs a label or a size`);
  }
  const choice = parseChoice({ file, path, value: { agent: raw.agent, model: raw.model } });
  return {
    ...(raw.label === undefined
      ? {}
      : { label: parseString({ file, path: `${path}.label`, value: raw.label }) }),
    ...(raw.size === undefined
      ? {}
      : { size: parseString({ file, path: `${path}.size`, value: raw.size }) }),
    ...choice,
  };
};

export const parseRoutes = ({ file, path, value }: Field) =>
  requireList({ file, path, value }).map((route, i) =>
    parseRoute({ file, path: `${path}[${i}]`, value: route }),
  );

export const parseEscalate = ({ file, path, value }: Field) =>
  requireList({ file, path, value }).map((step, i) => {
    const raw = asObject({ file, path: `${path}[${i}]`, value: step });
    rejectUnknownKeys({ file, raw, allowed: ['agent', 'model'] });
    return parseChoice({ file, path: `${path}[${i}]`, value: raw });
  });
