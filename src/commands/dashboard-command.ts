import { readFile } from 'node:fs/promises';
import { DIST_DIR, parseDashboardArgs, startDashboard } from '#/dashboard';
import { MACHINE_PATHS } from './constants.ts';

const packageVersion = async () => {
  const text = await readFile(new URL('../../package.json', import.meta.url), 'utf8');
  const { version } = JSON.parse(text) as { version?: unknown };
  return typeof version === 'string' ? version : 'unknown';
};

export const dashboardCommand = async (argv: string[]) => {
  const { port } = parseDashboardArgs(argv);
  const dashboard = await startDashboard({
    port,
    runsDir: MACHINE_PATHS.runsDir,
    logsDir: MACHINE_PATHS.logsDir,
    distDir: DIST_DIR,
    version: await packageVersion(),
  });
  console.log(`Dashboard: http://localhost:${dashboard.port}`);
  console.log('Press Ctrl-C to stop.');
  await new Promise<void>((resolve) => {
    process.once('SIGINT', () => resolve());
    process.once('SIGTERM', () => resolve());
  });
  await dashboard.close();
  return 0;
};
