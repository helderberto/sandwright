import type { Settings } from '#/shared';
import { SETTINGS } from './settings-schema.ts';
import type { SettingsLayer } from './settings-types.ts';

// The value of each key: the last layer that sets it, else the default.
export const flattenSettings = (layers: readonly (SettingsLayer | undefined)[]): SettingsLayer =>
  Object.assign({}, ...SETTINGS.map(({ key, default: value }) => ({ [key]: value })), ...layers);

// Every value was checked by its schema entry's parse, or is the entry's default, so the cast holds.
const at = <T>(flat: SettingsLayer, key: string) => flat[key] as T;

export const resolveSettings = (layers: readonly (SettingsLayer | undefined)[]): Settings => {
  const flat = flattenSettings(layers);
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
    network: { allow: at(flat, 'network.allow'), mode: at(flat, 'network.mode') },
    preflight: { ignoreChecks: at(flat, 'preflight.ignoreChecks') },
  };
};
