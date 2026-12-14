import { statfs } from 'node:fs/promises';
import { dirname } from 'node:path';
import { readBatches } from '#/batches';
import { loadMachineConfig } from '#/config';
import { countStale, runReadiness } from '#/doctor';
import { isProcessAlive } from '#/run-state';
import { readSlotPids } from '#/slots';
import { MACHINE_PATHS } from './constants.ts';
import { machineFacts, systemDeps } from './doctor-command.ts';
import { listedProjects, projectStatusesNow } from './machine-projects.ts';

// A folder not made yet sits on its parent's disk: home's is close enough.
const freeBytes = async (dir: string) => {
  const stats = await statfs(dir).catch(() => statfs(MACHINE_PATHS.home));
  return stats.bavail * stats.bsize;
};

const staleCount = async () => {
  const [batches, slots, checkSlots] = await Promise.all([
    readBatches(MACHINE_PATHS.batchesDir),
    readSlotPids(MACHINE_PATHS.slotsDir),
    readSlotPids(MACHINE_PATHS.checkSlotsDir),
  ]);
  return countStale({ batches, slotPids: [...slots, ...checkSlots], isAlive: isProcessAlive });
};

export const machineReadiness = async () => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile).catch(() => ({ defaults: {} }));
  const [statuses, free, stale] = await Promise.all([
    projectStatusesNow().catch(() => []),
    Promise.all([dirname(MACHINE_PATHS.runsDir), dirname(MACHINE_PATHS.stageDir)].map(freeBytes)),
    staleCount(),
  ]);
  return runReadiness({
    deps: systemDeps(),
    facts: machineFacts(null),
    live: {
      repos: listedProjects(config).map(({ repo }) => repo),
      states: statuses.map(({ state }) => state),
      freeBytes: free,
      staleCount: stale,
    },
  });
};
