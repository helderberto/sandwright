import { loadMachineConfig } from '#/config';
import { DEFAULT_PORT, LOG_LINES, readRunLog } from '#/dashboard';
import { readPauses } from '#/pause';
import { readQueues } from '#/queue';
import type { RunRecord } from '#/run-view';
import { isProcessAlive, readRunRecords } from '#/run-state';
import {
  formatStatusReport,
  isQuitKey,
  parseStatusArgs,
  POLL_MS,
  readStatus,
  SCREEN,
  screenFrame,
  statusMode,
  statusReport,
  watchStatus,
} from '#/status';
import { performAction, runStatusApp, type Snapshot, viewRuns } from '#/status-app';
import { readUsage } from '#/usage';
import { actionDeps } from './action-deps.ts';
import { machineSecrets } from './agent-secrets.ts';
import { MACHINE_PATHS } from './constants.ts';
import { useColor } from './use-color.ts';

const FOOTER = ['', 'Press q or Ctrl-C to quit.'];

const DASHBOARD_PROBE_MS = 500;

// The dashboard on its default port answers its health check when it's up.
const dashboardUrl = async () => {
  const url = `http://127.0.0.1:${DEFAULT_PORT}`;
  const up = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(DASHBOARD_PROBE_MS) })
    .then((res) => res.ok)
    .catch(() => false);
  return up ? url : null;
};

const readReport = async () => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile).catch(() => null);
  const [records, usage, queues, pauses, dashboard] = await Promise.all([
    readRunRecords({ dir: MACHINE_PATHS.runsDir }),
    readUsage(MACHINE_PATHS.usageFile),
    readQueues(MACHINE_PATHS.queuesDir),
    readPauses(MACHINE_PATHS.pausesDir),
    dashboardUrl(),
  ]);
  return statusReport({
    records,
    machine: {
      maxAgents: config?.maxAgents ?? null,
      usage,
      queues,
      pauses,
      dashboardUrl: dashboard,
    },
  });
};

const printSummary = async ({ json }: { json: boolean }) => {
  const report = await readReport();
  const color = useColor({ isTTY: process.stdout.isTTY, env: process.env });
  console.log(
    json ? JSON.stringify(report, null, 2) : formatStatusReport({ report, color }).join('\n'),
  );
  return 0;
};

const printTable = async () => {
  const width = process.stdout.isTTY ? process.stdout.columns : Infinity;
  const lines = await readStatus({
    dir: MACHINE_PATHS.runsDir,
    now: new Date(),
    width,
    color: false,
  });
  console.log(lines.join('\n'));
  return 0;
};

const quitOnKeys = (controller: AbortController) => {
  const onKey = (key: string) => {
    if (isQuitKey(key)) {
      controller.abort();
    }
  };
  const quit = () => controller.abort();
  process.stdin.setRawMode(true);
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', onKey).resume();
  process.once('SIGINT', quit).once('SIGTERM', quit);
  return () => {
    process.stdin.off('data', onKey).pause();
    process.stdin.setRawMode(false);
    process.off('SIGINT', quit).off('SIGTERM', quit);
  };
};

const watchLive = async () => {
  const controller = new AbortController();
  const release = quitOnKeys(controller);
  process.stdout.write(SCREEN.enter);
  try {
    await watchStatus({
      read: async () => [
        ...(await readStatus({
          dir: MACHINE_PATHS.runsDir,
          now: new Date(),
          width: process.stdout.columns,
          color: useColor({ isTTY: process.stdout.isTTY, env: process.env }),
        })),
        ...FOOTER,
      ],
      draw: (lines) => process.stdout.write(screenFrame(lines)),
      pollMs: POLL_MS,
      signal: controller.signal,
    });
  } finally {
    process.stdout.write(SCREEN.leave);
    release();
  }
  return 0;
};

const readSnapshot = async (): Promise<Snapshot> => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile).catch(() => null);
  const records = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
  return {
    runs: viewRuns({ records, isAlive: isProcessAlive }),
    maxAgents: config?.maxAgents ?? null,
    now: Date.now(),
  };
};

// The selected run's log, masked. A log outside the logs folder reads as empty.
const readLog = async (run: RunRecord): Promise<readonly string[]> =>
  (await readRunLog({
    logPath: run.logPath,
    logsDir: MACHINE_PATHS.logsDir,
    count: LOG_LINES.max,
    secrets: machineSecrets([run.repo]),
  })) ?? [];

const interactive = () =>
  runStatusApp({
    read: readSnapshot,
    readLog,
    act: (request) => performAction(request, actionDeps()),
    color: useColor({ isTTY: process.stdout.isTTY, env: process.env }),
    pollMs: POLL_MS,
  });

const MODES = {
  interactive,
  summary: () => printSummary({ json: false }),
  json: () => printSummary({ json: true }),
  live: watchLive,
  table: printTable,
} as const;

export const statusCommand = async (argv: string[]) => {
  const args = parseStatusArgs(argv);
  const tty = { stdout: process.stdout.isTTY === true, stdin: process.stdin.isTTY === true };
  return MODES[statusMode({ args, tty })]();
};
