import { appendFile } from 'node:fs/promises';
import { createSandbox } from '@ai-hero/sandcastle';
import type { Preflight } from '#/shared';
import { abortable } from './abortable.ts';
import { firstFailure } from './first-failure.ts';
import { repoEnvKeys } from './repo-env-keys.ts';
import { SANDBOX_PROVIDERS, sandboxEnv, toSandcastleOptions } from './sandcastle-options.ts';

// The same sandbox and setup a run gets, on a fresh branch from the base, with no agent.
export const createSandcastlePreflight =
  (secrets: Readonly<Record<string, string>>): Preflight =>
  async (job, signal) => {
    const options = toSandcastleOptions(job);
    const session = await createSandbox({
      branch: job.branch,
      cwd: job.repo,
      sandbox: SANDBOX_PROVIDERS[job.sandbox]({
        env: sandboxEnv({ job, secrets, blanked: repoEnvKeys(job.repo) }),
        mounts: options.mounts,
      }),
      hooks: options.run.hooks,
      copyToWorktree: options.run.copyToWorktree,
      timeouts: options.run.timeouts,
    });
    try {
      return await firstFailure({
        checks: job.checks,
        shell: {
          exec: (command) => abortable({ signal, work: session.exec(command) }),
          log: (text) => appendFile(job.logPath, text),
        },
      });
    } finally {
      await session.close();
    }
  };
