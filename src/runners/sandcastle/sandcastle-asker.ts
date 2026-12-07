import { claudeCode, run } from '@ai-hero/sandcastle';
import type { Asker, Job } from '#/shared';
import { repoEnvKeys } from './repo-env-keys.ts';
import { SANDBOX_PROVIDERS, sandboxEnv, toSandcastleOptions } from './sandcastle-options.ts';

// An inline prompt reaches the agent as it is: Sandcastle fills placeholders only in prompt files.
export const toAskOptions = ({ job, prompt }: { job: Job; prompt: string }) => {
  const options = toSandcastleOptions(job).run;
  return {
    cwd: options.cwd,
    prompt,
    maxIterations: 1,
    name: options.name,
    branchStrategy: options.branchStrategy,
    logging: options.logging,
    idleTimeoutSeconds: options.idleTimeoutSeconds,
    hooks: options.hooks,
  };
};

// One agent pass that answers a question. Resolves to what the agent printed.
export const createSandcastleAsker =
  (secrets: Readonly<Record<string, string>>): Asker =>
  async ({ job, prompt }, signal) => {
    const options = toSandcastleOptions(job);
    const sandbox = SANDBOX_PROVIDERS[job.sandbox]({
      env: sandboxEnv({ job, secrets, blanked: repoEnvKeys(job.repo) }),
      mounts: options.mounts,
    });
    const result = await run({
      ...toAskOptions({ job, prompt }),
      agent: claudeCode(job.model, options.agent),
      sandbox,
      signal,
    });
    return result.stdout;
  };
