import { HOST_GIT_CONFIG } from './constants.ts';
import { createExec } from './exec.ts';
import type { Exec } from './types.ts';

// git on the host, in a repo an agent has worked in: none of the repo's hooks or fsmonitor run.
export const createHostGit = (repo: string): Exec =>
  createExec({ bin: 'git', cwd: repo, prefix: HOST_GIT_CONFIG });
