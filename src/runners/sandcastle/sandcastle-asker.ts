import { run } from '@ai-hero/sandcastle';
import type { Job } from '#/shared';
import type { AskRequest } from '#/runners';
import { repoEnvKeys } from './repo-env-keys.ts';
import { sandcastleAgent } from './sandcastle-agent.ts';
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

export const askSandcastle = async ({
  job,
  secrets,
  agent,
  settings,
  prompt,
  signal,
}: AskRequest) => {
  const options = toSandcastleOptions(job);
  const result = await run({
    ...toAskOptions({ job, prompt }),
    agent: sandcastleAgent({ agent, model: job.model, settings }),
    sandbox: SANDBOX_PROVIDERS[job.sandbox]({
      env: sandboxEnv({ job, secrets, blanked: repoEnvKeys(job.repo) }),
      mounts: options.mounts,
    }),
    signal,
  });
  return result.stdout;
};
