import { appendFile } from 'node:fs/promises';
import type { Agent } from '#/agents';
import { updateWithMain } from '#/merge';
import type { Updater } from '#/shared';
import type { Sandbox } from '#/runners';
import { abortable } from './abortable.ts';
import { agentSettings } from './agent-settings.ts';
import { checkedAgentOptions } from './checked-agent.ts';
import { briefPrompt } from './runner.ts';
import { sessionSections } from './session-sections.ts';
import { stdout } from './stdout.ts';
import { updateSession } from './update-session.ts';

// A fresh sandbox on the run's branch, since the run's own closed when it finished.
export const createUpdater =
  ({
    sandbox,
    agent,
    secrets,
  }: {
    sandbox: Sandbox;
    agent: Agent;
    secrets: Readonly<Record<string, string>>;
  }): Updater =>
  async ({ job, base }, signal) => {
    const session = await sandbox.create({ job, secrets });
    try {
      const head = (await stdout(session.exec('git rev-parse HEAD'))).trim();
      const settings = checkedAgentOptions({
        agent: agentSettings(job),
        hook: { checks: job.checks, base: head, sections: sessionSections(job) },
      });
      await updateWithMain({
        session: updateSession({
          sandbox: {
            exec: (command) => abortable({ signal, work: session.exec(command) }),
            pass: async ({ prompt, maxIterations }) => {
              await session.run({
                agent,
                settings,
                prompt,
                maxIterations,
                signal,
                trackActivity: () => {},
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
