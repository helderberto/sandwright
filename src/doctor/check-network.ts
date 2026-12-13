import { PROJECT_FILE, resolveNetwork, type MachineConfig, type ProjectConfig } from '#/config';
import { warn } from './result.ts';
import type { CheckResult } from './types.ts';

// The machine file owns network.allow and network.mode: a project's own can only narrow them.
export const checkNetwork = ({
  machine,
  project,
}: {
  machine: MachineConfig['settings'];
  project: ProjectConfig['settings'];
}): CheckResult | null => {
  const { droppedHosts, droppedMode } = resolveNetwork({ machine, project });
  if (droppedHosts.length === 0 && !droppedMode) {
    return null;
  }
  return warn({
    id: 'network',
    label: 'Network',
    detail: [
      ...(droppedHosts.length === 0
        ? []
        : [`${droppedHosts.join(', ')} listed in network.allow but not allowed by the machine`]),
      ...(droppedMode ? ['network.mode observe is ignored in a project file'] : []),
    ].join('; '),
    fix: `set network.allow and network.mode in the machine config, not in ${PROJECT_FILE}`,
  });
};
