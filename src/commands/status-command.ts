import { loadMachineConfig } from '#/config';
import { DEFAULT_PORT } from '#/dashboard';
import { readPauses } from '#/pause';
import { readQueues } from '#/queue';
import { readRunRecords } from '#/run-state';
import {
  formatStatusReport,
  isQuitKey,
  parseStatusArgs,
  POLL_MS,
  readStatus,
  SCREEN,
  screenFrame,
  statusReport,
  watchStatus,
} from '#/status';
import { readUsage } from '#/usage';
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

// A pipe or a terminal without a keyboard can't redraw or take q, so --watch gives it one table.
export const statusCommand = async (argv: string[]) => {
  const { json, watch } = parseStatusArgs(argv);
  if (!watch) {
    return printSummary({ json });
  }
  return process.stdout.isTTY && process.stdin.isTTY ? watchLive() : printTable();
};
