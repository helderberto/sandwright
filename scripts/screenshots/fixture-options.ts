import { join } from 'node:path';
import type { DashboardOptions } from '#/dashboard';

export const fixturePaths = (stateDir: string) => ({
  runsDir: join(stateDir, 'runs'),
  logsDir: join(stateDir, 'logs'),
  controlDir: join(stateDir, 'control'),
});

// The dashboard on the fixture folder alone: no machine config, batches or secrets are read.
export const fixtureOptions = ({
  stateDir,
  distDir,
  version,
}: {
  stateDir: string;
  distDir: string;
  version: string;
}): DashboardOptions => ({
  ...fixturePaths(stateDir),
  port: 0,
  lan: null,
  distDir,
  version,
  installedVersion: async () => version,
  readSecrets: () => [],
  readMachine: async () => ({
    maxAgents: 4,
    defaults: {},
    watches: [],
    usage: null,
    queues: [],
    projects: [],
    batchQueues: [],
  }),
});
