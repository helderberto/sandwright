import type { ServerResponse } from 'node:http';
import { loadProjectConfig } from '#/config';
import { createHostGit } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { readRunRecords } from '#/run-state';
import type { RunDefaults } from '#/shared';
import { readyIssuesUrl } from './ready-issues-url.ts';
import { sendJson } from './respond.ts';

export interface ProjectLinks {
  readonly repo: string;
  readonly readyIssuesUrl: string | null;
  // The run defaults its config sets, or null when its config can't be read.
  readonly defaults: Partial<RunDefaults> | null;
}

const linksOf = async (repo: string): Promise<ProjectLinks> => {
  const remote = await createHostGit(repo)(['remote', 'get-url', 'origin']).catch(() => '');
  const config = await loadProjectConfig(repo).catch(() => null);
  return {
    repo,
    readyIssuesUrl: readyIssuesUrl({ remote, labels: config?.labels ?? DEFAULT_LABEL_NAMES }),
    defaults: config?.defaults ?? null,
  };
};

// Each repo with runs, where its ready issues are, and its run defaults.
export const serveProjects = async ({ res, runsDir }: { res: ServerResponse; runsDir: string }) => {
  const repos = [...new Set((await readRunRecords({ dir: runsDir })).map(({ repo }) => repo))];
  sendJson({ res, status: 200, body: { projects: await Promise.all(repos.map(linksOf)) } });
};
