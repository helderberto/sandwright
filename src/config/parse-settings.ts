import { asRecord, rejectUnknownKeys } from './parse-fields.ts';
import { SETTINGS } from './settings-schema.ts';
import type { SettingsLayer } from './settings-types.ts';

const groupOf = (key: string) => key.split('.')[0] ?? key;

const fieldOf = (key: string) => key.split('.').slice(1).join('.');

// The top-level keys the settings use. A file's own parser allows these.
export const SETTINGS_TOP_KEYS: readonly string[] = [
  ...new Set(SETTINGS.map(({ key }) => groupOf(key))),
];

// A config object gets a settings field only when its file sets one.
export const settingsField = (layer: SettingsLayer) =>
  Object.keys(layer).length === 0 ? {} : { settings: layer };

// Reads the settings a config file sets, as one value per dotted key. Other keys are left alone,
// except inside a group the settings share with nothing else.
export const parseSettings = ({
  file,
  raw,
  shared = [],
}: {
  file: string;
  raw: Readonly<Record<string, unknown>>;
  // Keys another parser reads in a group the settings also use, such as the label roles.
  shared?: readonly string[];
}): SettingsLayer =>
  Object.fromEntries(
    SETTINGS.flatMap((setting) => {
      const group = groupOf(setting.key);
      const field = fieldOf(setting.key);
      if (field === '') {
        return raw[group] === undefined
          ? []
          : [[setting.key, setting.parse({ file, path: group, value: raw[group] })]];
      }
      const inner = asRecord({ file, path: group, value: raw[group] });
      rejectUnknownKeys({
        file,
        raw: inner,
        allowed: [
          ...SETTINGS.filter(({ key }) => groupOf(key) === group).map(({ key }) => fieldOf(key)),
          ...(group === 'labels' ? shared : []),
        ],
      });
      return inner[field] === undefined
        ? []
        : [[setting.key, setting.parse({ file, path: setting.key, value: inner[field] })]];
    }),
  );
