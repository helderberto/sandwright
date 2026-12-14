import type { ServerResponse } from 'node:http';
import { health } from './health.ts';
import { sendJson } from './respond.ts';
import type { DashboardOptions } from './types.ts';

export const serveHealth = async ({
  res,
  options,
  port,
  kind,
}: {
  res: ServerResponse;
  options: DashboardOptions;
  port: number;
  kind: 'health' | 'ready';
}) => {
  if (kind === 'health') {
    return sendJson({ res, status: 200, body: await health({ ...options, port }) });
  }
  const readiness = (await options.readReadiness?.()) ?? { ok: true, checks: [] };
  return sendJson({ res, status: readiness.ok ? 200 : 503, body: readiness });
};
