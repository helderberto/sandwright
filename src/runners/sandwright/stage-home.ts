import { existsSync } from 'node:fs';
import { cp } from 'node:fs/promises';
import { loginHomeOf } from '#/host-setup';
import { AGENT, type Job } from '#/shared';

// The staged Claude home is Claude Code's, and the login files are whatever the agent's login left.
const sources = (job: Job) => [
  ...(job.agent === AGENT.claudeCode ? [job.claudeHome] : []),
  loginHomeOf(job.claudeHome),
];

// Fills a run's private home with what the agent needs of the real one, and nothing else.
export const stageHome = async ({ job, home }: { job: Job; home: string }) => {
  for (const source of sources(job).filter((path) => existsSync(path))) {
    await cp(source, home, { recursive: true, dereference: true });
  }
};
