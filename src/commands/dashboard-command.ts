import { hostname, networkInterfaces } from 'node:os';
import { readBatches } from '#/batches';
import { loadMachineConfig } from '#/config';
import {
  dashboardUrls,
  DIST_DIR,
  generateToken,
  lanAddresses,
  lanHostnames,
  machineState,
  parseDashboardArgs,
  startDashboard,
} from '#/dashboard';
import { createExec, createHostGit } from '#/exec';
import { isProcessAlive } from '#/run-state';
import { readQueues } from '#/queue';
import { readUsage } from '#/usage';
import { machineSecrets } from './agent-secrets.ts';
import { DASHBOARD_TOKEN_ENV, watchDashboard } from './dashboard-watch.ts';
import { MACHINE_PATHS } from './constants.ts';
import { packageVersion } from './package-version.ts';
import { publishApproved } from './publish-approved.ts';

// Read on each request, so a changed cap or new usage shows without a restart. A broken config shows no cap.
const readMachine = async () => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile).catch(() => null);
  return machineState({
    maxAgents: config?.maxAgents ?? null,
    defaults: config?.defaults ?? {},
    batches: await readBatches(MACHINE_PATHS.batchesDir),
    isAlive: isProcessAlive,
    usage: await readUsage(MACHINE_PATHS.usageFile),
    queues: await readQueues(MACHINE_PATHS.queuesDir),
  });
};

// Under --watch, the supervising process hands down its token, so a restart keeps it.
const lanAccess = (token = process.env[DASHBOARD_TOKEN_ENV] ?? generateToken()) => {
  const interfaces = networkInterfaces();
  return {
    token,
    name: hostname(),
    addresses: lanAddresses(interfaces),
    hostnames: lanHostnames({ hostname: hostname(), interfaces }),
  };
};

type LanAccess = ReturnType<typeof lanAccess>;

// The token goes to this terminal only: never to a log or a run record.
const printLan = ({ access, port }: { access: LanAccess; port: number }) => {
  const urls = dashboardUrls({
    port,
    token: access.token,
    hostname: access.name,
    addresses: access.addresses,
  });
  console.log(`Dashboard (this machine): ${urls.local}`);
  urls.lan.forEach((url) => console.log(`On your phone (same Wi-Fi): ${url}`));
  console.log(
    'Warning: anyone on this network with the link can see run names, branches and logs. Ctrl-C stops it.',
  );
};

export const dashboardCommand = async (argv: string[]) => {
  const { port, lan, watch } = parseDashboardArgs(argv);
  if (watch) {
    return watchDashboard({ port, lan });
  }
  const access = lan ? lanAccess() : null;
  const dashboard = await startDashboard({
    lan: access === null ? null : { token: access.token, hostnames: access.hostnames },
    port,
    runsDir: MACHINE_PATHS.runsDir,
    logsDir: MACHINE_PATHS.logsDir,
    controlDir: MACHINE_PATHS.controlDir,
    distDir: DIST_DIR,
    version: await packageVersion(),
    installedVersion: () => packageVersion(),
    readSecrets: machineSecrets,
    readMachine,
    publishRun: (record) =>
      publishApproved(record, {
        gh: createExec({ bin: 'gh', cwd: record.repo }),
        git: createHostGit(record.repo),
        secrets: machineSecrets([record.repo]),
      }),
  });
  if (access === null) {
    console.log(`Dashboard: http://localhost:${dashboard.port}`);
    console.log('Press Ctrl-C to stop.');
  } else {
    printLan({ access, port: dashboard.port });
  }
  await new Promise<void>((resolve) => {
    process.once('SIGINT', () => resolve());
    process.once('SIGTERM', () => resolve());
  });
  await dashboard.close();
  return 0;
};
