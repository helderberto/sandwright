import { rm } from 'node:fs/promises';
import { agentNamed, type Agent } from '#/agents';
import { LoginRefusedError, loginHomeOf, stageLoginFiles, writeBackLoginFiles } from '#/host-setup';
import type { SandboxSession } from '#/runners';
import type { Job } from '#/shared';

// The run's agent, the reviewer's and each escalation step's: every one logs in inside the sandbox.
const loginFilesOf = ({ job, agent }: { job: Job; agent: Agent }) => {
  const reviewer = job.review && job.reviewAgent !== undefined ? [agentNamed(job.reviewAgent)] : [];
  const escalated = (job.escalate ?? []).map((step) => agentNamed(step.agent));
  return [agent, ...reviewer, ...escalated]
    .filter((one, i, all) => all.findIndex(({ name }) => name === one.name) === i)
    .flatMap((one) => one.loginFiles);
};

// Copies the agent's login files for this run alone. Without a host home, a run has none.
const stageRunLogin = async ({ job, agent }: { job: Job; agent: Agent }) => {
  if (job.loginHome !== undefined) {
    await stageLoginFiles({
      home: job.loginHome,
      files: loginFilesOf({ job, agent }),
      target: loginHomeOf(job),
    });
  }
};

// The staged login lives for this run alone, whichever way it ends.
export const withRunLogin = async <T>({
  job,
  agent,
  run,
}: {
  job: Job;
  agent: Agent;
  run: () => Promise<T>;
}) => {
  await stageRunLogin({ job, agent });
  try {
    return await run();
  } finally {
    await rm(loginHomeOf(job), { recursive: true, force: true });
  }
};

// Any login file an agent can refresh may come back changed. The host keeps the newest.
// A failure is logged and never fails the run, and never names a token.
export const writeBackRunLogin = async ({
  job,
  agent,
  session,
  log,
}: {
  job: Job;
  agent: Agent;
  session: Pick<SandboxSession, 'exec'>;
  log: (text: string) => Promise<void>;
}) => {
  if (job.loginHome === undefined) {
    return;
  }
  try {
    const written = await writeBackLoginFiles({
      home: job.loginHome,
      files: loginFilesOf({ job, agent }),
      read: async (path) => {
        const result = await session.exec(`cat "$HOME/${path}" 2>/dev/null`);
        return result.exitCode === 0 ? result.stdout : null;
      },
    });
    if (written.length > 0) {
      await log(`\nsandwright: wrote back ${written.join(', ')}\n`);
    }
  } catch (error) {
    const why = error instanceof LoginRefusedError ? `: ${error.message}` : '';
    await log(`\nsandwright: could not write back the login files${why}\n`);
  }
};
