import { createSandbox } from '@ai-hero/sandcastle';
import type { Sandbox } from '#/runners';
import { repoEnvKeys } from './repo-env-keys.ts';
import { sandcastleAgent } from './sandcastle-agent.ts';
import { askSandcastle } from './sandcastle-asker.ts';
import { SANDBOX_PROVIDERS, sandboxEnv, toSandcastleOptions } from './sandcastle-options.ts';
import { streamLogging } from './stream-logging.ts';

// The sandbox seam on Sandcastle: Seatbelt on macOS, Bubblewrap on Linux.
export const sandcastleSandbox: Sandbox = {
  create: async ({ job, secrets }) => {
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
    return {
      exec: (command, execOptions) => session.exec(command, execOptions),
      run: ({ agent, settings, signal, trackActivity, read, ...pass }) =>
        session.run({
          agent: sandcastleAgent({ agent, model: job.model, settings }),
          prompt: pass.prompt,
          maxIterations: pass.maxIterations,
          name: job.name,
          logging: streamLogging({ job, trackActivity, read }),
          idleTimeoutSeconds: options.run.idleTimeoutSeconds,
          ...(pass.completionSignal === undefined
            ? {}
            : { completionSignal: [...pass.completionSignal] }),
          signal,
        }),
      close: async () => {
        await session.close();
      },
    };
  },
  ask: askSandcastle,
};
