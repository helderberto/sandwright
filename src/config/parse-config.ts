import { parseMachineSandbox } from './parse-host-ports.ts';
import { parseAgent, parseBudget, parseContextLimit, parseSandbox } from '#/plan';
import type { RunDefaults } from '#/shared';
import { MACHINE_FILE } from './constants.ts';
import {
  asRecord,
  isRecord,
  parseBoolean,
  parseCount,
  parsePositive,
  parseString,
  rejectUnknownKeys,
} from './parse-fields.ts';
import { parseMemoryMax } from './parse-memory-max.ts';
import { parseDashboard } from './parse-dashboard.ts';
import { parseProjects } from './parse-projects.ts';
import { parseSettings, SETTINGS_TOP_KEYS, settingsField } from './parse-settings.ts';
import { parseRemote } from './parse-remote.ts';
import { parseReport } from './parse-report.ts';
import type { MachineConfig } from './types.ts';

export {
  asRecord,
  isRecord,
  parseBoolean,
  parseString,
  rejectUnknownKeys,
} from './parse-fields.ts';

const DEFAULT_KEYS = [
  'agent',
  'parallel',
  'budget',
  'iterations',
  'model',
  'merge',
  'review',
  'reviewAgent',
  'reviewModel',
  'contextLimit',
  'cpuQuota',
  'memoryMax',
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
    ...(raw.agent === undefined
      ? {}
      : { agent: parseAgent({ label: `${file}: defaults.agent`, value: raw.agent }) }),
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
    ...(raw.reviewAgent === undefined
      ? {}
      : {
          reviewAgent: parseAgent({
            label: `${file}: defaults.reviewAgent`,
            value: raw.reviewAgent,
          }),
        }),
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
    ...(raw.cpuQuota === undefined
      ? {}
      : { cpuQuota: parsePositive({ file, path: 'defaults.cpuQuota', value: raw.cpuQuota }) }),
    ...(raw.memoryMax === undefined
      ? {}
      : {
          memoryMb: parseMemoryMax({ label: `${file}: defaults.memoryMax`, value: raw.memoryMax }),
        }),
  };
};

const MACHINE_KEYS = [
  'skillsDir',
  'sandbox',
  'keepAwake',
  'machineName',
  'dashboard',
  'maxAgents',
  'maxChecks',
  'maxLoad',
  'checkWorkers',
  'projects',
  'remote',
  'report',
  'defaults',
  ...SETTINGS_TOP_KEYS,
] as const;

export const parseMachineConfig = (value: unknown): MachineConfig => {
  const raw = asRecord({ file: MACHINE_FILE, path: '', value });
  rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: MACHINE_KEYS });
  const { kind, hostPorts, vm } = isRecord(raw.sandbox)
    ? parseMachineSandbox(raw.sandbox)
    : { kind: raw.sandbox, hostPorts: undefined, vm: undefined };
  return {
    ...(hostPorts === undefined ? {} : { hostPorts }),
    ...(vm === undefined ? {} : { vm }),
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
    ...(raw.machineName === undefined
      ? {}
      : {
          machineName: parseString({
            file: MACHINE_FILE,
            path: 'machineName',
            value: raw.machineName,
          }),
        }),
    ...(raw.dashboard === undefined ? {} : { dashboard: parseDashboard(raw.dashboard) }),
    ...(raw.maxAgents === undefined
      ? {}
      : {
          maxAgents: parseCount({ file: MACHINE_FILE, path: 'maxAgents', value: raw.maxAgents }),
        }),
    ...(raw.maxChecks === undefined
      ? {}
      : {
          maxChecks: parseCount({ file: MACHINE_FILE, path: 'maxChecks', value: raw.maxChecks }),
        }),
    ...(raw.maxLoad === undefined
      ? {}
      : { maxLoad: parsePositive({ file: MACHINE_FILE, path: 'maxLoad', value: raw.maxLoad }) }),
    ...(raw.checkWorkers === undefined
      ? {}
      : {
          checkWorkers: parseCount({
            file: MACHINE_FILE,
            path: 'checkWorkers',
            value: raw.checkWorkers,
          }),
        }),
    ...(raw.projects === undefined ? {} : { projects: parseProjects(raw.projects) }),
    ...settingsField(
      parseSettings({
        file: MACHINE_FILE,
        raw: { ...raw, sandbox: isRecord(raw.sandbox) ? raw.sandbox : undefined },
        shared: ['kind', 'hostPorts', 'vm'],
      }),
    ),
    ...(raw.remote === undefined ? {} : { remote: parseRemote(raw.remote) }),
    ...(raw.report === undefined ? {} : { report: parseReport(raw.report) }),
    defaults: {
      ...parseDefaults({ file: MACHINE_FILE, value: raw.defaults }),
      ...(kind === undefined
        ? {}
        : { sandbox: parseSandbox({ label: `${MACHINE_FILE}: sandbox`, value: kind }) }),
    },
  };
};
