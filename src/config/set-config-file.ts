import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { MACHINE_FILE, PROJECT_FILE } from './constants.ts';
import { readJson } from './load-config.ts';
import { parseMachineConfig } from './parse-config.ts';
import { asRecord } from './parse-fields.ts';
import { parseProjectConfig } from './parse-project-config.ts';
import { readSettingInput, withSetting } from './set-setting.ts';

export const CONFIG_SCOPE = { machine: 'machine', project: 'project' } as const;

export type ConfigScope = (typeof CONFIG_SCOPE)[keyof typeof CONFIG_SCOPE];

const FILES = { machine: MACHINE_FILE, project: PROJECT_FILE } as const;

// Sets one setting in a config file, checking the value and the file it makes before it writes.
export const setConfigValue = async ({
  path,
  scope,
  key,
  text,
}: {
  path: string;
  scope: ConfigScope;
  key: string;
  text: string;
}) => {
  const file = FILES[scope];
  const value = readSettingInput({ file, key, text });
  const current = asRecord({ file, path: '', value: await readJson({ path, label: file }) });
  const next = withSetting({ raw: current, key, value });
  if (scope === CONFIG_SCOPE.machine) {
    parseMachineConfig(next);
  } else {
    parseProjectConfig(next);
  }
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(next, null, 2)}\n`);
  return value;
};
