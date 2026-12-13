import { capLimits, resolveBudget, resolvePlan, type LoadedConfig } from '#/config';
import type { CliArgs, MachineSize } from '#/shared';

// The run's plan and budget. A project limit above the machine's ceiling is capped and logged.
export const planRun = ({
  cli,
  config,
  size,
  log,
}: {
  cli: CliArgs;
  config: LoadedConfig;
  size?: MachineSize;
  log: (line: string) => void;
}) => {
  capLimits({ machine: config.machine.defaults, project: config.project.defaults }).notes.forEach(
    (note) => log(note),
  );
  return { plan: resolvePlan({ cli, ...config, size }), budget: resolveBudget({ cli, ...config }) };
};
