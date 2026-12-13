import { DEFAULT_SETTINGS, type Settings } from '#/shared';
import type { SettingsLayer } from './settings-types.ts';

// A project entry covers a machine entry when they match exactly, or when the project's wildcard
// covers every host the machine's entry names.
const covers = ({ project, machine }: { project: string; machine: string }) => {
  const [wanted, held] = [project.toLowerCase(), machine.toLowerCase()];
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
  const allow =
    projectHosts === undefined
      ? machineHosts
      : machineHosts.filter((held) =>
          projectHosts.some((listed) => covers({ project: listed, machine: held })),
        );
  return {
    network: {
      allow,
      mode: projectMode === 'enforce' ? ('enforce' as const) : machineMode,
    },
    droppedHosts: (projectHosts ?? []).filter(
      (listed) => !machineHosts.some((held) => covers({ project: listed, machine: held })),
    ),
    droppedMode: projectMode === 'observe' && machineMode !== 'observe',
  };
};
