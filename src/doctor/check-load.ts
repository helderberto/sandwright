import { resolveCheckLimits, type MachineConfig } from '#/config';
import { ok, warn } from './result.ts';
import type { CheckResult } from './types.ts';

const ID = { id: 'load', label: 'Machine load' } as const;

// Each agent's checks may start checkWorkers workers, so the real load is agents × workers.
export const checkLoad = ({
  config,
  cores,
}: {
  config: MachineConfig | null;
  cores: number;
}): CheckResult => {
  if (config?.maxAgents === undefined) {
    return ok({ ...ID, detail: 'no maxAgents set (optional)' });
  }
  const { checkWorkers } = resolveCheckLimits({ machine: config, cores });
  const total = config.maxAgents * checkWorkers;
  const sum = `${config.maxAgents} agents × ${checkWorkers} workers`;
  if (total > cores) {
    return warn({
      ...ID,
      detail: `${sum} is ${total}, over the ${cores} cores`,
      fix: 'lower maxAgents or checkWorkers in ~/.config/sandwright/config.json',
    });
  }
  return ok({ ...ID, detail: `${sum} fit ${cores} cores` });
};
