import type { ServerResponse } from 'node:http';
import { health } from './health.ts';
import { sendJson } from './respond.ts';
import type { DashboardOptions } from './types.ts';

export const serveHealth = async ({
  res,
  options,
  port,
  kind,
  detailed,
}: {
  res: ServerResponse;
  options: DashboardOptions;
  port: number;
  kind: 'health' | 'ready';
  detailed: boolean;
}) => {
  if (kind === 'health') {
    return sendJson({ res, status: 200, body: await health({ ...options, port }) });
  }
  const readiness = (await options.readReadiness?.()) ?? { ok: true, checks: [] };
  // Check names reveal the setup, such as which agents are installed: only a session sees them.
  const body = detailed ? readiness : { ok: readiness.ok };
  return sendJson({ res, status: readiness.ok ? 200 : 503, body });
};
