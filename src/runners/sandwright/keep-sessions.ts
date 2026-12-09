import { homedir } from 'node:os';
import type { Agent } from '#/agents';
import { isSessionId, worktreeOf, type Job } from '#/shared';

// Keeping a session is a courtesy to whoever takes the run over: it never fails the run.
// The sessions are copied out of the sandbox's private home before it goes.
export const keepSessions = async ({
  result,
  agent,
  job,
  from,
  log,
}: {
  result: { readonly iterations: readonly { readonly sessionId?: string }[] };
  agent: Agent;
  job: Pick<Job, 'repo' | 'branch'>;
  from: string;
  log: (text: string) => Promise<void>;
}) => {
  const sessionIds = result.iterations.flatMap(({ sessionId }) =>
    sessionId === undefined ? [] : [sessionId],
  );
  await Promise.all(
    sessionIds.map((sessionId) =>
      (isSessionId(sessionId)
        ? agent.keepSession({ sessionId, worktree: worktreeOf(job), from, to: homedir() })
        : Promise.reject(new Error('not a session id'))
      ).catch((error: unknown) =>
        log(
          `\nsandwright: could not keep session ${sessionId}: ${error instanceof Error ? error.message : String(error)}\n`,
        ),
      ),
    ),
  );
};
