import { DEFAULT_SETTINGS, type Settings } from '#/shared';
import type { SettingsLayer } from './settings-types.ts';

// One entry covers another when they match exactly, or when its wildcard covers every host the
// other names.
const covers = ({ pattern, host }: { pattern: string; host: string }) => {
  const [wanted, held] = [pattern.toLowerCase(), host.toLowerCase()];
  return wanted === held || (wanted.startsWith('*.') && held.endsWith(wanted.slice(1)));
};

// The machine file owns the network. A project may tighten it, never widen it: its mode counts only
// when `enforce`, and its host list only narrows the machine's.
export const resolveNetwork = ({
  machine,
  project,
}: {
  machine: SettingsLayer | undefined;
  project: SettingsLayer | undefined;
}) => {
  const machineHosts = (machine?.['network.allow'] ??
    DEFAULT_SETTINGS.network.allow) as readonly string[];
  const projectHosts = project?.['network.allow'] as readonly string[] | undefined;
  const machineMode = (machine?.['network.mode'] ??
    DEFAULT_SETTINGS.network.mode) as Settings['network']['mode'];
  const projectMode = project?.['network.mode'];
  const machineCovers = (listed: string) =>
    machineHosts.some((held) => covers({ pattern: held, host: listed }));
  const kept = (listed: string) =>
    machineCovers(listed) || machineHosts.some((held) => covers({ pattern: listed, host: held }));
  const allow =
    projectHosts === undefined
      ? machineHosts
      : [
          ...machineHosts.filter((held) =>
            projectHosts.some((listed) => covers({ pattern: listed, host: held })),
          ),
          ...projectHosts.filter(
            (listed) => machineCovers(listed) && !machineHosts.includes(listed),
          ),
        ];
  return {
    network: {
      allow,
      mode: projectMode === 'enforce' ? ('enforce' as const) : machineMode,
    },
    droppedHosts: (projectHosts ?? []).filter((listed) => !kept(listed)),
    droppedMode: projectMode === 'observe' && machineMode !== 'observe',
  };
};
