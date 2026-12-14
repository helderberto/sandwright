import { DEFAULT_SETTINGS } from '#/shared';
import { requireList } from './parse-fields.ts';
import type { SettingDef } from './settings-schema.ts';

interface Field {
  readonly file: string;
  readonly path: string;
  readonly value: unknown;
}

const MACH_PATTERN = /^[A-Za-z0-9._-]+\*?$/;

export const parseMachNames = ({ file, path, value }: Field) =>
  requireList({ file, path, value }).map((name, i) => {
    if (typeof name !== 'string' || !MACH_PATTERN.test(name)) {
      throw new Error(
        `${file}: ${path}[${i}] must be a Mach service name such as com.apple.FSEvents, with a trailing * for a prefix`,
      );
    }
    return name;
  });

export const MACH_SETTINGS: readonly SettingDef[] = [
  {
    key: 'sandbox.mach.register',
    kind: 'list',
    default: DEFAULT_SETTINGS.sandbox.mach.register,
    description:
      'Mach services a command in the macOS sandbox may register, such as `org.chromium.Chromium.MachPortRendezvousServer.*` for a headless Chromium. A trailing `*` matches a prefix. A project opens only the names the machine file lists',
    parse: parseMachNames,
  },
  {
    key: 'sandbox.mach.lookup',
    kind: 'list',
    default: DEFAULT_SETTINGS.sandbox.mach.lookup,
    description:
      'Mach services a command in the macOS sandbox may look up besides the built-in list. `com.apple.FSEvents` is off by default: it lets file watchers see file names outside the sandbox. A trailing `*` matches a prefix. A project opens only the names the machine file lists',
    parse: parseMachNames,
  },
];
