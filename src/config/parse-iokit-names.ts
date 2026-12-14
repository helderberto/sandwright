import { DEFAULT_SETTINGS } from '#/shared';
import { requireList } from './parse-fields.ts';
import type { SettingDef } from './settings-schema.ts';

interface Field {
  readonly file: string;
  readonly path: string;
  readonly value: unknown;
}

const IOKIT_PATTERN = /^[A-Za-z0-9_.]+$/;

export const parseIokitNames = ({ file, path, value }: Field) =>
  requireList({ file, path, value }).map((name, i) => {
    if (typeof name !== 'string' || !IOKIT_PATTERN.test(name)) {
      throw new Error(
        `${file}: ${path}[${i}] must be an IOKit user-client class name such as RootDomainUserClient`,
      );
    }
    return name;
  });

export const IOKIT_SETTINGS: readonly SettingDef[] = [
  {
    key: 'sandbox.iokit',
    kind: 'list',
    default: DEFAULT_SETTINGS.sandbox.iokit,
    description:
      'IOKit user-client classes a command in the macOS sandbox may open, such as `RootDomainUserClient` for a headless Chromium. Names match exactly, with no wildcard. A project opens only the names the machine file lists',
    parse: parseIokitNames,
  },
];
