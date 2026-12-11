import type { ServerResponse } from 'node:http';
import { redactReports } from './redact-reports.ts';
import { serveProjects } from './serve-projects.ts';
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

export const servePulls = async ({
  res,
  options,
}: {
  res: ServerResponse;
  options: DashboardOptions;
}) =>
  sendJson({
    res,
    status: 200,
    body: { pulls: await (options.readPulls?.() ?? {}) },
  });

// The read-only feeds the page asks for beside its runs.
export const serveFeed = ({
  res,
  options,
  kind,
}: {
  res: ServerResponse;
  options: DashboardOptions;
  kind: 'projects' | 'reports' | 'followUps' | 'pulls';
}) => {
  if (kind === 'projects') {
    return serveProjects({ res, runsDir: options.runsDir });
  }
  if (kind === 'reports') {
    return serveReports({ res, options });
  }
  return kind === 'followUps' ? serveFollowUps({ res, options }) : servePulls({ res, options });
};
