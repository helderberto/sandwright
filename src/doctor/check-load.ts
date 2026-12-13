import { resolveCheckLimits, type MachineConfig } from '#/config';
import type { MachineSize } from '#/shared';
import { ok, warn } from './result.ts';
import type { CheckResult } from './types.ts';

const ID = { id: 'load', label: 'Machine load' } as const;

// Only maxChecks suites run at once, each with checkWorkers workers. Queued agents add no load.
export const checkLoad = ({
  config,
  size,
  hostCpus,
}: {
  config: MachineConfig | null;
  size: MachineSize;
  hostCpus: number;
}): CheckResult => {
  if (config === null) {
    return ok({ ...ID, detail: 'no machine config (optional)' });
  }
  const { maxChecks, checkWorkers } = resolveCheckLimits({ machine: config, size, hostCpus });
  const total = maxChecks * checkWorkers;
  const sum = `${maxChecks} ${maxChecks === 1 ? 'check' : 'checks'} × ${checkWorkers} workers`;
  if (total > size.cpus) {
    return warn({
      ...ID,
      detail: `${sum} is ${total}, over the ${size.cpus} cores`,
      fix: 'lower maxChecks or checkWorkers in ~/.config/sandwright/config.json',
    });
  }
  return ok({ ...ID, detail: `${sum} fit ${size.cpus} cores` });
};
