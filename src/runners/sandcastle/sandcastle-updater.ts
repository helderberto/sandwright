import { appendFile } from 'node:fs/promises';
import { claudeCode, createSandbox } from '@ai-hero/sandcastle';
import { updateWithMain } from '#/merge';
import type { Updater } from '#/shared';
import { abortable } from './abortable.ts';
import { checkedAgentOptions } from './checked-agent.ts';
import { sessionSections } from './session-sections.ts';
import { repoEnvKeys } from './repo-env-keys.ts';
import { SANDBOX_PROVIDERS, sandboxEnv, toSandcastleOptions } from './sandcastle-options.ts';
import { briefPrompt } from './sandcastle-runner.ts';
import { stdout } from './stdout.ts';
import { streamLogging } from './stream-logging.ts';
import { updateSession } from './update-session.ts';

// A fresh sandbox on the run's branch, since the run's own closed when it finished.
export const createSandcastleUpdater =
  (secrets: Readonly<Record<string, string>>): Updater =>
  async ({ job, base }, signal) => {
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
      const head = (await stdout(session.exec('git rev-parse HEAD'))).trim();
      const agent = claudeCode(
        job.model,
        checkedAgentOptions({
          agent: options.agent,
          hook: { checks: job.checks, base: head, sections: sessionSections(job) },
        }),
      );
      await updateWithMain({
        session: updateSession({
          sandbox: {
            exec: (command) => abortable({ signal, work: session.exec(command) }),
            pass: async ({ prompt, maxIterations }) => {
              await session.run({
                agent,
                prompt,
                maxIterations,
                name: job.name,
                logging: streamLogging({ job, trackActivity: () => {} }),
                idleTimeoutSeconds: options.run.idleTimeoutSeconds,
                signal,
              });
            },
          },
          run: {
            job,
            task: await briefPrompt(job),
            base,
            log: (text) => appendFile(job.logPath, text),
          },
        }),
        run: { base, checks: job.checks },
      });
    } finally {
      await session.close();
    }
  };
