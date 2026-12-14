import { DEFAULT_SETTINGS, type Settings } from '#/shared';
import type { SettingsLayer } from './settings-types.ts';

type Mach = Settings['sandbox']['mach'];

const covers = ({ pattern, name }: { pattern: string; name: string }) =>
  pattern.endsWith('*') ? name.startsWith(pattern.slice(0, -1)) : pattern === name;

const namesOf = ({ layer, key }: { layer: SettingsLayer | undefined; key: keyof Mach }) =>
  (layer?.[`sandbox.mach.${key}`] ?? DEFAULT_SETTINGS.sandbox.mach[key]) as readonly string[];

export const splitByAllowance = ({
  project,
  machine,
}: {
  project: readonly string[];
  machine: readonly string[];
}) => ({
  open: project.filter((name) => machine.some((pattern) => covers({ pattern, name }))),
  dropped: project.filter((name) => !machine.some((pattern) => covers({ pattern, name }))),
});

// The machine file's names are an allowance, as with sandbox.hostPorts. A project opens only the
// names that allowance covers, so a cloned repo can't widen Mach access.
export const resolveMach = ({
  machine,
  project,
}: {
  machine: SettingsLayer | undefined;
  project: SettingsLayer | undefined;
}): { readonly mach: Mach; readonly dropped: Mach } => {
  const register = splitByAllowance({
    project: namesOf({ layer: project, key: 'register' }),
    machine: namesOf({ layer: machine, key: 'register' }),
  });
  const lookup = splitByAllowance({
    project: namesOf({ layer: project, key: 'lookup' }),
    machine: namesOf({ layer: machine, key: 'lookup' }),
  });
  return {
    mach: { register: register.open, lookup: lookup.open },
    dropped: { register: register.dropped, lookup: lookup.dropped },
  };
};
