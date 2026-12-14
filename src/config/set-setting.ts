import { isRecord } from './parse-fields.ts';
import { findSetting } from './describe-settings.ts';
import type { SettingKind } from './settings-schema.ts';

const asJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

// What the command line text stands for, before the schema checks it.
const rawValue = ({ kind, text }: { kind: SettingKind; text: string }): unknown => {
  if (kind === 'flag') {
    return text === 'true' || text === 'false' ? text === 'true' : text;
  }
  if (kind === 'number') {
    return text.trim() !== '' && Number.isFinite(Number(text)) ? Number(text) : text;
  }
  if (kind === 'list') {
    const json = asJson(text);
    return Array.isArray(json)
      ? json
      : text
          .split(',')
          .map((name) => name.trim())
          .filter((name) => name !== '');
  }
  return kind === 'labels' || kind === 'stacks' || kind === 'routes' ? asJson(text) : text;
};

// The value config set stores, or the reason the schema refuses it.
export const readSettingInput = ({
  file,
  key,
  text,
}: {
  file: string;
  key: string;
  text: string;
}) => {
  const setting = findSetting(key);
  return setting.parse({
    file,
    path: key,
    value: rawValue({ kind: setting.kind, text }),
  });
};

// A copy of the file's JSON with the dotted key set.
export const withSetting = ({
  raw,
  key,
  value,
}: {
  raw: Readonly<Record<string, unknown>>;
  key: string;
  value: unknown;
}): Readonly<Record<string, unknown>> => {
  const [head = key, ...rest] = key.split('.');
  if (rest.length === 0) {
    return { ...raw, [head]: value };
  }
  const inner = raw[head];
  return {
    ...raw,
    [head]: withSetting({ raw: isRecord(inner) ? inner : {}, key: rest.join('.'), value }),
  };
};
