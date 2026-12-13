import { capLimits, resolveBudget, resolvePlan, type LoadedConfig } from '#/config';
import { hostSize, machineSize } from '#/sandbox';
import type { CliArgs } from '#/shared';

// The run's plan and budget, and the size of the sandbox they fit. A project limit above the
// machine's ceiling is capped and logged.
export const planRun = async ({
  cli,
  config,
  log = console.log,
}: {
  cli: CliArgs;
  config: LoadedConfig;
  log?: (line: string) => void;
}) => {
  capLimits({ machine: config.machine.defaults, project: config.project.defaults }).notes.forEach(
    (note) => log(note),
  );
  const size = await machineSize({ vm: config.machine.vm, host: hostSize(), log });
  return {
    plan: resolvePlan({ cli, ...config, size }),
    budget: resolveBudget({ cli, ...config }),
    size,
  };
};
