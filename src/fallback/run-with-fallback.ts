import { agentNamed } from '#/agents';
import { EARLIER_END, type AgentName, type Job, type Outcome } from '#/shared';
import { handoverReason } from './handover-reason.ts';
import { nextAgent } from './next-agent.ts';
import type { Handover } from './types.ts';

interface Chain {
  readonly hasLogin: (agent: AgentName) => boolean;
  readonly onSwitch: (handover: Handover) => Promise<void>;
  readonly signal: AbortSignal;
  readonly now?: () => Date;
}

// Carries a plan limit that hands over past the attempt's own pause on it.
class HandoverError extends Error {
  readonly result: Error;

  constructor(result: Error) {
    super('Handed over', { cause: result });
    this.result = result;
  }
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const handedJob = ({
  job,
  to,
  reason,
  result,
}: {
  job: Job;
  to: AgentName;
  reason: string;
  result: Outcome | Error;
}): Job => ({
  ...job,
  agent: to,
  model: agentNamed(to).defaultModel,
  earlier: {
    note: job.earlier?.note ?? '',
    ended: EARLIER_END.handedOver,
    failedCheck: null,
    error: result instanceof Error ? null : (result.blocked ?? null),
    from: { agent: job.agent, reason },
  },
});

// Runs the job on its agent, then hands it to the next agent in its chain while one can't go on.
// The attempt calls handOver with what it caught, before its own pause at the plan limit.
// After the last agent, a plan limit fails the run; any other outcome ends it as it is.
export const runWithFallback = async (
  { job, chain }: { job: Job; chain: Chain },
  attempt: (job: Job, handOver: (error: unknown) => never) => Promise<Outcome>,
): Promise<Outcome> => {
  const { fallback } = job;
  if (fallback === undefined) {
    return attempt(job, (error) => {
      throw error;
    });
  }
  const now = chain.now ?? (() => new Date());
  const run = { fallback, earlier: job.earlier, first: job.agent === fallback.agents[0] };
  const reasonOf = (result: Outcome | Error) =>
    chain.signal.aborted ? null : handoverReason({ result, run, now: now() });
  const handOver = (error: unknown): never => {
    const result = toError(error);
    throw reasonOf(result) === null ? result : new HandoverError(result);
  };
  const result = await attempt(job, handOver).catch((error: unknown) => {
    if (error instanceof HandoverError) {
      return error.result;
    }
    throw error;
  });
  const reason = reasonOf(result);
  if (reason === null) {
    return result instanceof Error ? Promise.reject(result) : result;
  }
  const to = nextAgent({ chain: fallback.agents, current: job.agent, hasLogin: chain.hasLogin });
  if (to === null) {
    if (result instanceof Error) {
      throw new Error(
        `${job.agent} stopped: ${reason}. No agent is left in the fallback chain: ${fallback.agents.join(', ')}`,
        { cause: result },
      );
    }
    return result;
  }
  const next = handedJob({ job, to, reason, result });
  await chain.onSwitch({ from: job.agent, to, reason, model: next.model });
  return runWithFallback({ job: next, chain }, attempt);
};
