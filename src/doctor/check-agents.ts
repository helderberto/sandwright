import { resolveCheckLimits, RUN_MEMORY_MB, type MachineConfig } from '#/config';
import type { MachineSize } from '#/shared';
import { ok, warn } from './result.ts';
import type { CheckResult } from './types.ts';

const ID = { id: 'agents', label: 'Agent capacity' } as const;

// Each agent needs its memory budget, or its lint and tests get killed.
export const checkAgents = ({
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
  const { maxAgents } = resolveCheckLimits({ machine: config, size, hostCpus });
  const total = maxAgents * RUN_MEMORY_MB;
  const sum = `${maxAgents} ${maxAgents === 1 ? 'agent' : 'agents'} × ${RUN_MEMORY_MB}M`;
  if (total > size.memoryMb) {
    return warn({
      ...ID,
      detail: `${sum} is ${total}M, over the ${size.memoryMb}M of memory`,
      fix: 'lower maxAgents in ~/.config/sandwright/config.json, or leave it out to fit the memory',
    });
  }
  return ok({ ...ID, detail: `${sum} fit ${size.memoryMb}M of memory` });
};
