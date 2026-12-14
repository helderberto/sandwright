import type { ServerResponse } from 'node:http';
import { createHostGit } from '#/exec';
import { evidencePath, readRunRecords } from '#/run-state';
import { createRedact } from '#/shared';
import { readWork } from './read-work.ts';
import { fileSize, sendError, sendFile, sendJson } from './respond.ts';
import type { DashboardOptions } from './server.ts';
import { isInside } from './static-file.ts';

// A run's commits and changes, masked. Git only reads.
export const serveWork = async ({
  res,
  options,
  id,
}: {
  res: ServerResponse;
  options: DashboardOptions;
  id: string;
}) => {
  const records = await readRunRecords({ dir: options.runsDir });
  const record = records.find((candidate) => candidate.id === id);
  if (record === undefined) {
    sendError({ res, status: 404 });
    return;
  }
  const work = await readWork({ git: createHostGit(record.repo), run: record });
  const redact = createRedact((options.readSecrets ?? (() => []))([record.repo]));
  const body =
    work === null
      ? null
      : {
          ...work,
          commits: work.commits.map((commit) => ({ ...commit, subject: redact(commit.subject) })),
        };
  sendJson({ res, status: 200, body: { work: body } });
};

// A screenshot the run's record names, from its own folder in the state. Nothing else is served.
export const serveEvidence = async ({
  res,
  options,
  route,
}: {
  res: ServerResponse;
  options: DashboardOptions;
  route: { id: string; name: string };
}) => {
  const records = await readRunRecords({ dir: options.runsDir });
  const record = records.find(({ id }) => id === route.id);
  const recorded = record?.evidence?.some(({ name }) => name === route.name) === true;
  const path =
    record === undefined || !recorded
      ? null
      : evidencePath({ logPath: record.logPath, name: route.name });
  const size =
    path !== null && isInside({ root: options.logsDir, path }) ? await fileSize(path) : null;
  if (path === null || size === null) {
    sendError({ res, status: 404 });
    return;
  }
  sendFile({ res, path, size });
};
