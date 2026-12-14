import type { Settings } from '#/shared';
import { resolveIokit } from './resolve-iokit.ts';
import { resolveMach } from './resolve-mach.ts';
import { resolveNetwork } from './resolve-network.ts';
import { SETTINGS } from './settings-schema.ts';
import type { SettingsLayer } from './settings-types.ts';

// The value of each key: the last layer that sets it, else the default.
const flattenSettings = (layers: readonly (SettingsLayer | undefined)[]): SettingsLayer =>
  Object.assign({}, ...SETTINGS.map(({ key, default: value }) => ({ [key]: value })), ...layers);

// Every value was checked by its schema entry's parse, or is the entry's default, so the cast holds.
const at = <T>(flat: SettingsLayer, key: string) => flat[key] as T;

// The project layer wins key by key, except for the network, which the machine file owns.
export const resolveSettings = ({
  machine,
  project,
}: {
  machine: SettingsLayer | undefined;
  project: SettingsLayer | undefined;
}): Settings => {
  const flat = flattenSettings([machine, project]);
  return {
    branchPrefix: at(flat, 'branchPrefix'),
    pullRequest: {
      labels: at(flat, 'pullRequest.labels'),
      draft: at(flat, 'pullRequest.draft'),
      title: at(flat, 'pullRequest.title'),
    },
    merge: {
      method: at(flat, 'merge.method'),
      deleteBranch: at(flat, 'merge.deleteBranch'),
    },
    labels: { extra: at(flat, 'labels.extra') },
    network: resolveNetwork({ machine, project }).network,
    sandbox: {
      mach: resolveMach({ machine, project }).mach,
      iokit: resolveIokit({ machine, project }).iokit,
    },
    preflight: { ignoreChecks: at(flat, 'preflight.ignoreChecks') },
    routes: at(flat, 'routes'),
    escalate: at(flat, 'escalate'),
    agent: { maxTurns: at(flat, 'agent.maxTurns'), maxBudgetUsd: at(flat, 'agent.maxBudgetUsd') },
    lessons: { enabled: at(flat, 'lessons.enabled'), file: at(flat, 'lessons.file') },
  };
};
