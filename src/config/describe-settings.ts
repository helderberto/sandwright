import { SETTINGS, type SettingDef } from './settings-schema.ts';
import type { SettingsLayer } from './settings-types.ts';

export const SETTING_SOURCE = {
  default: 'default',
  machine: 'machine file',
  project: 'project file',
} as const;

export type SettingSource = (typeof SETTING_SOURCE)[keyof typeof SETTING_SOURCE];

export interface SettingRow {
  readonly key: string;
  readonly value: unknown;
  readonly source: SettingSource;
}

const sourceOf = ({
  key,
  machine,
  project,
}: {
  key: string;
  machine: SettingsLayer;
  project: SettingsLayer;
}) => {
  if (key in project) {
    return SETTING_SOURCE.project;
  }
  return key in machine ? SETTING_SOURCE.machine : SETTING_SOURCE.default;
};

// Every setting with its value, and the file that set it: the project file wins over the machine file.
export const describeSettings = ({
  machine = {},
  project = {},
}: {
  machine?: SettingsLayer;
  project?: SettingsLayer;
}): readonly SettingRow[] =>
  SETTINGS.map(({ key, default: fallback }) => {
    const source = sourceOf({ key, machine, project });
    const layer = {
      default: { [key]: fallback },
      'machine file': machine,
      'project file': project,
    };
    return { key, value: layer[source][key], source };
  });

export const findSetting = (key: string): SettingDef => {
  const found = SETTINGS.find((setting) => setting.key === key);
  if (found === undefined) {
    throw new Error(`Unknown setting "${key}". Settings: ${SETTINGS.map((s) => s.key).join(', ')}`);
  }
  return found;
};
