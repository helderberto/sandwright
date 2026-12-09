import type { ServerResponse } from 'node:http';
import { redactReports } from './redact-reports.ts';
import { sendJson } from './respond.ts';
import type { DashboardOptions } from './types.ts';

export const serveReports = async ({
  res,
  options,
}: {
  res: ServerResponse;
  options: DashboardOptions;
}) =>
  sendJson({
    res,
    status: 200,
    body: { reports: redactReports((await options.readReports?.()) ?? []) },
  });

export const serveFollowUps = async ({
  res,
  options,
}: {
  res: ServerResponse;
  options: DashboardOptions;
}) =>
  sendJson({
    res,
    status: 200,
    body: { followUps: await (options.readFollowUps?.() ?? []) },
  });
