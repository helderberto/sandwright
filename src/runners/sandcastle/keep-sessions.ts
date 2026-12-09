import { homedir } from 'node:os';
import type { Agent } from '#/agents';
import { worktreeOf, type Job } from '#/shared';

// Keeping a session is a courtesy to whoever takes the run over: it never fails the run.
export const keepSessions = async ({
  result,
  agent,
  job,
  log,
}: {
  result: { readonly iterations: readonly { readonly sessionId?: string }[] };
  agent: Agent;
  job: Pick<Job, 'repo' | 'branch'>;
  log: (text: string) => Promise<void>;
}) => {
  const sessionIds = result.iterations.flatMap(({ sessionId }) =>
    sessionId === undefined ? [] : [sessionId],
  );
  await Promise.all(
    sessionIds.map((sessionId) =>
      agent
        .keepSession({ sessionId, repo: job.repo, worktree: worktreeOf(job), home: homedir() })
        .catch((error: unknown) =>
          log(
            `\nsandwright: could not keep session ${sessionId}: ${error instanceof Error ? error.message : String(error)}\n`,
          ),
        ),
    ),
  );
};
