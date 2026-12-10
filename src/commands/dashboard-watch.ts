import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DIST_DIR, superviseDashboard } from '#/dashboard';
import { installStamp } from './install-stamp.ts';

const WATCH_MS = 2000;

interface DashboardMode {
  readonly port: number;
  readonly lan: boolean;
  readonly remote: boolean;
}

// A new process each time, so a restart runs the code installed now, not the code in memory.
// Paired devices keep their sessions: those live in the state folder, not the process.
const spawnDashboard = ({ port, lan, remote }: DashboardMode) => {
  const child = spawn(
    process.execPath,
    [
      ...process.execArgv,
      process.argv[1] ?? '',
      'dashboard',
      '--port',
      String(port),
      ...(lan ? ['--lan'] : []),
      ...(remote ? ['--remote'] : []),
    ],
    { stdio: 'inherit' },
  );
  return Promise.resolve({
    close: async () => {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill('SIGTERM');
        await once(child, 'exit');
      }
    },
  });
};

export const watchDashboard = async ({ port, lan, remote }: DashboardMode) => {
  const stopping = new AbortController();
  const stop = () => stopping.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  await superviseDashboard({
    start: () => spawnDashboard({ port, lan, remote }),
    readStamp: () => installStamp({ distDir: DIST_DIR }),
    intervalMs: WATCH_MS,
    signal: stopping.signal,
    onRestart: () => console.log('sandwright changed: restarting the dashboard.'),
  });
  return 0;
};
