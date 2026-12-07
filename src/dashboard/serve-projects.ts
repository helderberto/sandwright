import type { ServerResponse } from 'node:http';
import { createHostGit } from '#/exec';
import { readRunRecords } from '#/run-state';
import { readyIssuesUrl } from './ready-issues-url.ts';
import { sendJson } from './respond.ts';

export interface ProjectLinks {
  readonly repo: string;
  readonly readyIssuesUrl: string | null;
}

const linksOf = async (repo: string): Promise<ProjectLinks> => {
  const remote = await createHostGit(repo)(['remote', 'get-url', 'origin']).catch(() => '');
  return { repo, readyIssuesUrl: readyIssuesUrl(remote) };
};

// Each repo with runs, and where its agent-ready issues are, from its origin remote.
export const serveProjects = async ({ res, runsDir }: { res: ServerResponse; runsDir: string }) => {
  const repos = [...new Set((await readRunRecords({ dir: runsDir })).map(({ repo }) => repo))];
  sendJson({ res, status: 200, body: { projects: await Promise.all(repos.map(linksOf)) } });
};
