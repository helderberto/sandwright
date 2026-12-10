import { HOST_GIT_CONFIG } from './constants.ts';
import { withoutRepoGitEnv } from '#/shared';
import { disableConfigHooks } from './disable-config-hooks.ts';
import { createExec } from './exec.ts';
import type { Exec } from './types.ts';

// git on the host, in a repo an agent has worked in: none of the repo's hooks or fsmonitor run.
// Config-defined hooks are looked up per call, as the agent may add one between calls.
// A hook's GIT_DIR and friends are dropped, so git acts on `repo`, not the repo that ran the hook.
export const createHostGit = (repo: string): Exec => {
  const withPrefix = (prefix: readonly string[]) =>
    createExec({
      bin: 'git',
      cwd: repo,
      prefix,
      env: { ...withoutRepoGitEnv(process.env), LC_ALL: 'C' },
    });
  const base = withPrefix(HOST_GIT_CONFIG);
  return async (args) =>
    withPrefix([...HOST_GIT_CONFIG, ...(await disableConfigHooks(base))])(args);
};
