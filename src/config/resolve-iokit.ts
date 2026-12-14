import { DEFAULT_SETTINGS } from '#/shared';
import { splitByAllowance } from './resolve-mach.ts';
import type { SettingsLayer } from './settings-types.ts';

const namesOf = (layer: SettingsLayer | undefined) =>
  (layer?.['sandbox.iokit'] ?? DEFAULT_SETTINGS.sandbox.iokit) as readonly string[];

// The machine file's classes are an allowance, as with sandbox.mach. A project opens only the
// classes it covers, by exact name.
export const resolveIokit = ({
  machine,
  project,
}: {
  machine: SettingsLayer | undefined;
  project: SettingsLayer | undefined;
}): { readonly iokit: readonly string[]; readonly dropped: readonly string[] } => {
  const { open, dropped } = splitByAllowance({
    project: namesOf(project),
    machine: namesOf(machine),
  });
  return { iokit: open, dropped };
};
