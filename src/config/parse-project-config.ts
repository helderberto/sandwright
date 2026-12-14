import {
  ACCESS_KEY_PATTERN,
  DEFAULT_TEST_FILES,
  ENV_FILE_PATTERN,
  ENV_TEMPLATE_PATTERN,
  FILES_PLACEHOLDER,
  PROJECT_FILE,
} from './constants.ts';
import {
  asRecord,
  isRecord,
  parseBoolean,
  parseDefaults,
  parseString,
  rejectUnknownKeys,
} from './parse-config.ts';
import { isInsideRepo, parseList } from './parse-fields.ts';
import { parseSchedules } from './parse-schedules.ts';
import type { ProjectConfig } from './types.ts';
import { NOTES_MODE, NOTES_MODES, type NotesMode } from '#/notes';
import { DEFAULT_LABEL_NAMES, LABEL_ROLES, type LabelNames } from '#/labels';
import { SECRET_PATTERN } from '#/shared';
import { parseEvidence } from './parse-evidence.ts';
import { parseHostPorts, parseProjectVm } from './parse-host-ports.ts';
import { parseSettings, SETTINGS_TOP_KEYS, settingsField } from './parse-settings.ts';

const rejectAccessWidening = (value: unknown) => {
  if (typeof value === 'string' && SECRET_PATTERN.test(value)) {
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
      throw new Error(`${PROJECT_FILE} must not hold secrets or mounts: "${key}"`);
    }
    rejectAccessWidening(inner);
  }
};

const parseProjectList = ({ path, value }: { path: string; value: unknown }) =>
  parseList({ file: PROJECT_FILE, path, value: value ?? [] });

export const isEnvFile = (path: string) => {
  const name = path.split(/[\\/]/).at(-1) ?? '';
  return ENV_FILE_PATTERN.test(name) && !ENV_TEMPLATE_PATTERN.test(name);
};

const parseRepoPaths = (value: unknown) =>
  parseProjectList({ path: 'copyToWorktree', value }).map((path, i) => {
    const at = `${PROJECT_FILE}: copyToWorktree[${i}]`;
    if (!isInsideRepo(path)) {
      throw new Error(`${at} must be a path inside the repo, got "${path}"`);
    }
    if (isEnvFile(path)) {
      throw new Error(
        `${at} must not be an env file, got "${path}". Make one from a template in setup`,
      );
    }
    return path;
  });

const parseHoldPaths = (value: unknown) =>
  parseProjectList({ path: 'holdPaths', value }).map((path, i) => {
    if (!isInsideRepo(path)) {
      throw new Error(
        `${PROJECT_FILE}: holdPaths[${i}] must be a path inside the repo, got "${path}"`,
      );
    }
    return path;
  });

const parseEnv = (value: unknown): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.entries(asRecord({ file: PROJECT_FILE, path: 'env', value })).map(([key, inner]) => {
      if (typeof inner !== 'string') {
        throw new Error(`${PROJECT_FILE}: env.${key} must be a string`);
      }
      return [key, inner];
    }),
  );

const parseTriage = (value: unknown) => {
  const raw = asRecord({ file: PROJECT_FILE, path: 'triage', value });
  rejectUnknownKeys({ file: PROJECT_FILE, raw, allowed: ['trustedAuthors'] });
  return {
    trustedAuthors: parseProjectList({ path: 'triage.trustedAuthors', value: raw.trustedAuthors }),
  };
};

const parseTestCommand = (value: unknown) => {
  if (value === undefined) {
    return null;
  }
  const command = parseString({ file: PROJECT_FILE, path: 'testCommand', value });
  if (!command.includes(FILES_PLACEHOLDER)) {
    throw new Error(`${PROJECT_FILE}: testCommand must hold ${FILES_PLACEHOLDER}`);
  }
  return command;
};

const isNotesMode = (value: unknown): value is NotesMode =>
  NOTES_MODES.some((mode) => mode === value);

const parseNotes = (value: unknown): NotesMode => {
  if (value === undefined) {
    return NOTES_MODE.issueAndPr;
  }
  if (!isNotesMode(value)) {
    throw new Error(`${PROJECT_FILE}: notes must be one of ${NOTES_MODES.join(', ')}`);
  }
  return value;
};

const parseLabels = (value: unknown): LabelNames => {
  const raw = asRecord({ file: PROJECT_FILE, path: 'labels', value });
  rejectUnknownKeys({ file: PROJECT_FILE, raw, allowed: [...LABEL_ROLES, 'extra'] });
  return {
    ...DEFAULT_LABEL_NAMES,
    ...Object.fromEntries(
      Object.entries(raw)
        .filter(([role]) => role !== 'extra')
        .map(([role, name]) => [
          role,
          parseString({ file: PROJECT_FILE, path: `labels.${role}`, value: name }),
        ]),
    ),
  };
};

export const parseProjectConfig = (value: unknown): ProjectConfig => {
  rejectAccessWidening(value);
  const raw = asRecord({ file: PROJECT_FILE, path: '', value });
  if (raw.projects !== undefined) {
    throw new Error(`${PROJECT_FILE}: projects belongs in ~/.config/sandwright/config.json`);
  }
  rejectUnknownKeys({
    file: PROJECT_FILE,
    raw,
    allowed: [
      'setup',
      'beforeRun',
      'afterRun',
      'checks',
      'checkGuard',
      'copyToWorktree',
      'env',
      'defaults',
      'triage',
      'failFirst',
      'testFiles',
      'testCommand',
      'notes',
      'labels',
      'holdPaths',
      'evidence',
      'schedules',
      'sandbox',
      ...SETTINGS_TOP_KEYS,
    ],
  });
  // Only checked here: the guard hook and the publish hold read it from the repo itself.
  parseProjectList({ path: 'checkGuard', value: raw.checkGuard });
  return {
    setup: parseProjectList({ path: 'setup', value: raw.setup }),
    beforeRun: parseProjectList({ path: 'beforeRun', value: raw.beforeRun }),
    afterRun: parseProjectList({ path: 'afterRun', value: raw.afterRun }),
    // null: not set, so the project's own typecheck and test scripts are used.
    checks:
      raw.checks === undefined ? null : parseProjectList({ path: 'checks', value: raw.checks }),
    copyToWorktree: parseRepoPaths(raw.copyToWorktree),
    env: parseEnv(raw.env),
    defaults: parseDefaults({ file: PROJECT_FILE, value: raw.defaults }),
    triage: parseTriage(raw.triage),
    failFirst:
      raw.failFirst === undefined
        ? true
        : parseBoolean({ file: PROJECT_FILE, path: 'failFirst', value: raw.failFirst }),
    testFiles:
      raw.testFiles === undefined
        ? DEFAULT_TEST_FILES
        : parseProjectList({ path: 'testFiles', value: raw.testFiles }),
    testCommand: parseTestCommand(raw.testCommand),
    notes: parseNotes(raw.notes),
    labels: parseLabels(raw.labels),
    holdPaths: parseHoldPaths(raw.holdPaths),
    ...(raw.evidence === undefined ? {} : { evidence: parseEvidence(raw.evidence) }),
    ...(raw.schedules === undefined ? {} : { schedules: parseSchedules(raw.schedules) }),
    ...(raw.sandbox === undefined ? {} : { hostPorts: parseHostPorts(raw.sandbox) }),
    ...(raw.sandbox === undefined || parseProjectVm(raw.sandbox) === undefined
      ? {}
      : { vm: parseProjectVm(raw.sandbox) }),
    ...settingsField(
      parseSettings({ file: PROJECT_FILE, raw, shared: [...LABEL_ROLES, 'hostPorts', 'vm'] }),
    ),
  };
};
