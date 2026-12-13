import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { hostname, networkInterfaces } from 'node:os';
import { ACCESS_LOG_SHOWN, readAccessLog } from '#/access-log';
import { readBatchQueues } from '#/batch-queue';
import { readBatches } from '#/batches';
import { loadConfig, loadMachineConfig, resolveSettings } from '#/config';
import {
  dashboardUrls,
  DIST_DIR,
  lanAddresses,
  lanHostname,
  lanHostnames,
  machineState,
  parseDashboardArgs,
  startDashboard,
} from '#/dashboard';
import { createExec, createHostGit } from '#/exec';
import { isProcessAlive, readRunRecords } from '#/run-state';
import { readQueues } from '#/queue';
import { readReports } from '#/report';
import { identityCheckFor } from '#/remote';
import { readUsage } from '#/usage';
import { machineSecrets } from './agent-secrets.ts';
import { bonjourName } from './bonjour-name.ts';
import { projectStatusesNow } from './machine-projects.ts';
import { accessLogCommand, allowFromConfig, journalAndFile } from './dashboard-access.ts';
import { devicesCommand, pairCommand } from './dashboard-devices.ts';
import { followUpsOf, openFixFor } from './dashboard-follow-ups.ts';
import { dashboardReaders, issueUrlsOfRuns } from './link-states.ts';
import { watchDashboard } from './dashboard-watch.ts';
import { MACHINE_PATHS } from './constants.ts';
import { pushControl } from './push-control.ts';
import { REPORTS_FILE } from './report-files.ts';
import { hostStats } from './host-stats.ts';
import { dashboardSetup } from './dashboard-setup.ts';
import { installStamp } from './install-stamp.ts';
import { packageVersion } from './package-version.ts';
import { publishApproved } from './publish-approved.ts';

// Read on each request, so a changed cap or new usage shows without a restart. A broken config shows no cap.
const readMachine = async () => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile).catch(() => null);
  return machineState({
    machineName: config?.machineName ?? hostname(),
    theme: config?.dashboard?.theme,
    reportAt: config?.report?.at,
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
    batchQueues: await readBatchQueues({
      dir: MACHINE_PATHS.batchQueueDir,
      isAlive: isProcessAlive,
    }),
  });
};

const DEVICE_FILES = {
  devicesFile: MACHINE_PATHS.devicesFile,
  pairingFile: MACHINE_PATHS.pairingFile,
};

const readCommand = (command: string, args: readonly string[]) =>
  execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

const lanAccess = () => {
  const interfaces = networkInterfaces();
  const name = bonjourName({ platform: process.platform, read: readCommand, fallback: hostname() });
  return {
    name,
    addresses: lanAddresses(interfaces),
    hostnames: lanHostnames({ hostname: name, interfaces }),
  };
};

type LanAccess = ReturnType<typeof lanAccess>;

// Plain addresses: a phone pairs with a one-time code before it gets in.
const printLan = ({ access, port }: { access: LanAccess; port: number }) => {
  const urls = dashboardUrls({ port, hostname: access.name, addresses: access.addresses });
  console.log(`Dashboard (this machine): ${urls.local}`);
  urls.lan.forEach((url) => console.log(`On your phone (same Wi-Fi): ${url}`));
  console.log(
    'Pair your phone first: sandwright dashboard pair, or Pair a phone in Settings on this machine.',
  );
  console.log(
    'Warning: paired devices see run names, branches and logs, over plain HTTP. Ctrl-C stops it.',
  );
};

const REMOTE_HINT = `--remote needs "remote" in ${MACHINE_PATHS.configFile}: see docs/dashboard.md`;

// Starts from the config, then reads the allow list again on each request and open stream.
const remoteAccess = async () => {
  const { remote } = await loadMachineConfig(MACHINE_PATHS.configFile);
  if (remote === undefined) {
    throw new Error(REMOTE_HINT);
  }
  return {
    config: remote,
    check: identityCheckFor(remote),
    provider: remote.provider,
    devices: DEVICE_FILES,
    readAllow: allowFromConfig(MACHINE_PATHS.configFile),
  };
};

const printRemote = ({ hostname, count }: { hostname: string; count: number }) => {
  console.log(`Dashboard (remote): https://${hostname}/`);
  console.log(
    `Only ${count} identit${count === 1 ? 'y' : 'ies'} on remote.allow get in, and each device pairs first.`,
  );
  console.log('Listening on this machine only: the tunnel connects out. Ctrl-C stops it.');
};

const untilStopped = () => {
  const stopping = new AbortController();
  process.once('SIGINT', () => stopping.abort());
  process.once('SIGTERM', () => stopping.abort());
  return stopping.signal;
};

const followUpProjects = {
  repos: async () => [
    ...new Set((await readRunRecords({ dir: MACHINE_PATHS.runsDir })).map(({ repo }) => repo)),
  ],
  gh: (repo: string) => createExec({ bin: 'gh', cwd: repo }),
  issueUrls: issueUrlsOfRuns(() => readRunRecords({ dir: MACHINE_PATHS.runsDir })),
  labels: async (repo: string) =>
    (await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo })).project.labels,
};

export const dashboardCommand = async (argv: string[]) => {
  const [first, ...rest] = argv;
  if (first === 'pair') {
    const access = lanAccess();
    return pairCommand({
      argv: rest,
      files: DEVICE_FILES,
      hosts: [lanHostname(access.name), ...access.addresses],
      signal: untilStopped(),
    });
  }
  if (first === 'devices') {
    return devicesCommand({
      argv: rest,
      files: DEVICE_FILES,
      record: journalAndFile(MACHINE_PATHS.accessLogFile),
    });
  }
  if (first === 'log') {
    return accessLogCommand({ file: MACHINE_PATHS.accessLogFile });
  }
  const { port, lan, watch, remote } = parseDashboardArgs(argv);
  if (watch) {
    return watchDashboard({ port, lan, remote });
  }
  const remoteSetup = remote ? await remoteAccess() : null;
  const access = lan ? lanAccess() : null;
  const dashboard = await startDashboard({
    lan: access === null ? null : { hostnames: access.hostnames, devices: DEVICE_FILES },
    remote: remoteSetup,
    accessLog: journalAndFile(MACHINE_PATHS.accessLogFile),
    port,
    runsDir: MACHINE_PATHS.runsDir,
    logsDir: MACHINE_PATHS.logsDir,
    controlDir: MACHINE_PATHS.controlDir,
    distDir: DIST_DIR,
    version: await packageVersion(),
    installedVersion: () => packageVersion(),
    build: () => installStamp({ distDir: DIST_DIR }),
    startedAt: Date.now(),
    hostStats,
    readSecrets: machineSecrets,
    readMachine,
    readReports: () => readReports(REPORTS_FILE),
    push: pushControl,
    setup: dashboardSetup,
    readFollowUps: () => followUpsOf(followUpProjects),
    ...dashboardReaders(followUpProjects),
    openFix: openFixFor(followUpProjects),
    publishRun: async (record) => {
      const { machine, project } = await loadConfig({
        machinePath: MACHINE_PATHS.configFile,
        repo: record.repo,
      });
      return publishApproved(record, {
        gh: createExec({ bin: 'gh', cwd: record.repo }),
        git: createHostGit(record.repo),
        secrets: machineSecrets([record.repo]),
        labels: project.labels,
        settings: resolveSettings({ machine: machine.settings, project: project.settings }),
      });
    },
  });
  if (remoteSetup !== null) {
    console.log(`Dashboard (this machine): http://localhost:${dashboard.port}`);
    printRemote({ hostname: remoteSetup.config.hostname, count: remoteSetup.config.allow.length });
  } else if (access === null) {
    console.log(`Dashboard: http://localhost:${dashboard.port}`);
    console.log('Press Ctrl-C to stop.');
  } else {
    printLan({ access, port: dashboard.port });
  }
  await once(untilStopped(), 'abort');
  await dashboard.close();
  return 0;
};
