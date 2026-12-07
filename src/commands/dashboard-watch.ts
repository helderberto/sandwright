import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { DIST_DIR, generateToken, superviseDashboard } from '#/dashboard';
import { installStamp } from './install-stamp.ts';

export const DASHBOARD_TOKEN_ENV = 'SANDWRIGHT_DASHBOARD_TOKEN';

const WATCH_MS = 2000;

// A new process each time, so a restart runs the code installed now, not the code in memory.
// The token goes through the environment: never on a command line others can list.
const spawnDashboard = ({ port, token }: { port: number; token: string | null }) => {
  const lan = token === null ? [] : ['--lan'];
  const env = token === null ? process.env : { ...process.env, [DASHBOARD_TOKEN_ENV]: token };
  const child = spawn(
    process.execPath,
    [...process.execArgv, process.argv[1] ?? '', 'dashboard', '--port', String(port), ...lan],
    { stdio: 'inherit', env },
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

export const watchDashboard = async ({ port, lan }: { port: number; lan: boolean }) => {
  const token = lan ? generateToken() : null;
  const stopping = new AbortController();
  const stop = () => stopping.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  await superviseDashboard({
    start: () => spawnDashboard({ port, token }),
    readStamp: () => installStamp({ distDir: DIST_DIR }),
    intervalMs: WATCH_MS,
    signal: stopping.signal,
    onRestart: () => console.log('sandwright changed: restarting the dashboard.'),
  });
  return 0;
};
