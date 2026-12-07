import { hostname, networkInterfaces } from 'node:os';
import {
  dashboardUrls,
  DIST_DIR,
  generateToken,
  lanAddresses,
  lanHostnames,
  parseDashboardArgs,
  startDashboard,
} from '#/dashboard';
import { machineSecrets } from './agent-secrets.ts';
import { DASHBOARD_TOKEN_ENV, watchDashboard } from './dashboard-watch.ts';
import { MACHINE_PATHS } from './constants.ts';
import { packageVersion } from './package-version.ts';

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
