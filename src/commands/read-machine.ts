import { hostname } from 'node:os';
import { ACCESS_LOG_SHOWN, readAccessLog } from '#/access-log';
import { readBatchQueues } from '#/batch-queue';
import { readBatches } from '#/batches';
import { loadMachineConfig } from '#/config';
import { machineState } from '#/dashboard';
import { readFailingChecks } from '#/doctor';
import { readQueues } from '#/queue';
import { isProcessAlive } from '#/run-state';
import { readUsage } from '#/usage';
import { MACHINE_PATHS } from './constants.ts';
import { READINESS_FILE } from './report-files.ts';
import { flakySightingsNow, projectStatusesNow } from './machine-projects.ts';

// Read on each request, so a changed cap or new usage shows without a restart. A broken config shows no cap.
export const readMachine = async () => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile).catch(() => null);
  return machineState({
    machineName: config?.machineName ?? hostname(),
    theme: config?.dashboard?.theme,
    maxAgents: config?.maxAgents ?? null,
    defaults: config?.defaults ?? {},
    batches: await readBatches(MACHINE_PATHS.batchesDir),
    isAlive: isProcessAlive,
    usage: await readUsage(MACHINE_PATHS.usageFile),
    queues: await readQueues(MACHINE_PATHS.queuesDir),
    refusals: readAccessLog({ file: MACHINE_PATHS.accessLogFile, limit: ACCESS_LOG_SHOWN }).filter(
      (event) => event.kind === 'refused',
    ),
    projects: await projectStatusesNow().catch(() => []),
    flaky: await flakySightingsNow().catch(() => []),
    failing: await readFailingChecks(READINESS_FILE),
    batchQueues: await readBatchQueues({
      dir: MACHINE_PATHS.batchQueueDir,
      isAlive: isProcessAlive,
    }),
  });
};
