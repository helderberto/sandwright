import { capLimits, resolveBudget, resolvePlan, type LoadedConfig } from '#/config';
import type { CliArgs } from '#/shared';

// The run's plan and budget. A project limit above the machine's ceiling is capped and logged.
export const planRun = ({
  cli,
  config,
  log,
}: {
  cli: CliArgs;
  config: LoadedConfig;
  log: (line: string) => void;
}) => {
  capLimits({ machine: config.machine.defaults, project: config.project.defaults }).notes.forEach(
    (note) => log(note),
  );
  return { plan: resolvePlan({ cli, ...config }), budget: resolveBudget({ cli, ...config }) };
};
