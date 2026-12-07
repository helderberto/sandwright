import type { ServerResponse } from 'node:http';
import { createHostGit } from '#/exec';
import { readRunRecords } from '#/run-state';
import { createRedact } from '#/shared';
import { readWork } from './read-work.ts';
import { sendError, sendJson } from './respond.ts';
import type { DashboardOptions } from './server.ts';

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
