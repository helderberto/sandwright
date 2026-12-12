import { DEFAULT_PORT } from '#/dashboard';

const DASHBOARD_PROBE_MS = 500;

// The dashboard on its default port answers its health check when it's up.
export const dashboardUrl = async (port: number = DEFAULT_PORT) => {
  const url = `http://127.0.0.1:${port}`;
  const up = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(DASHBOARD_PROBE_MS) })
    .then((res) => res.ok)
    .catch(() => false);
  return up ? url : null;
};
