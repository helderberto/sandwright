import type { ServerResponse } from 'node:http';
import { readRunRecords } from '#/run-state';
import { readRunLog } from './read-run-log.ts';
import { sendError, sendJson } from './respond.ts';
import type { DashboardOptions } from './server.ts';

const noSecrets = () => [];

export const serveLog = async ({
  res,
  options,
  route,
}: {
  res: ServerResponse;
  options: DashboardOptions;
  route: { id: string; lines: number };
}) => {
  const records = await readRunRecords({ dir: options.runsDir });
  const record = records.find(({ id }) => id === route.id);
  // Only a log a record names, and only inside the logs folder, whatever the record says.
  const lines =
    record === undefined
      ? null
      : await readRunLog({
          logPath: record.logPath,
          logsDir: options.logsDir,
          count: route.lines,
          secrets: (options.readSecrets ?? noSecrets)([record.repo]),
        });
  if (lines === null) {
    sendError({ res, status: 404 });
    return;
  }
  sendJson({ res, status: 200, body: { lines } });
};
