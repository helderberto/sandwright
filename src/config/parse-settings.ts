import { asRecord, rejectUnknownKeys } from './parse-fields.ts';
import { SETTINGS } from './settings-schema.ts';
import type { SettingsLayer } from './settings-types.ts';

const groupOf = (key: string) => key.split('.')[0] ?? key;

const fieldOf = (key: string) => key.split('.').slice(1).join('.');

// The top-level keys the settings use. A file's own parser allows these.
export const SETTINGS_TOP_KEYS: readonly string[] = [
  ...new Set(SETTINGS.map(({ key }) => groupOf(key))),
];

// A field may sit one record deeper, as in sandbox.mach.lookup. That record allows only its siblings.
const valueAt = ({
  file,
  group,
  inner,
  field,
  fields,
}: {
  file: string;
  group: string;
  inner: Readonly<Record<string, unknown>>;
  field: string;
  fields: readonly string[];
}): unknown => {
  const [head = '', ...rest] = field.split('.');
  if (rest.length === 0) {
    return inner[head];
  }
  if (inner[head] === undefined) {
    return undefined;
  }
  const nested = asRecord({ file, path: `${group}.${head}`, value: inner[head] });
  rejectUnknownKeys({
    file,
    raw: nested,
    allowed: fields
      .filter((name) => name.startsWith(`${head}.`))
      .map((name) => name.slice(head.length + 1)),
  });
  return nested[rest.join('.')];
};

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
  // Keys another parser reads in a group the settings also use, such as the label roles or sandbox.hostPorts.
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
      const fields = SETTINGS.filter(({ key }) => groupOf(key) === group).map(({ key }) =>
        fieldOf(key),
      );
      rejectUnknownKeys({
        file,
        raw: inner,
        allowed: [...new Set(fields.map((name) => name.split('.')[0] ?? name)), ...shared],
      });
      const value = valueAt({ file, group, inner, field, fields });
      return value === undefined
        ? []
        : [[setting.key, setting.parse({ file, path: setting.key, value })]];
    }),
  );
