import type { Agent, AgentEvent } from '#/agents';
import { capWatch } from './cap-watch.ts';
import { contextWatch } from './context-watch.ts';
import { costWatch } from './cost-of.ts';
import { failureWatch } from './failure-watch.ts';
import type { Pass } from './types.ts';

interface WatchedPassInput {
  readonly agent: Pick<Agent, 'parseLine'>;
  // In tokens. Null means no limit: the pass only reads its context size.
  readonly limit: number | null;
  readonly signal: AbortSignal;
  // Runs the agent with the pass's signal, sending each stream event to read.
  readonly run: (pass: { signal: AbortSignal; read: (event: AgentEvent) => void }) => Promise<Pass>;
  // The commits the agent made in a pass cut short.
  readonly commits: () => Promise<number>;
}

// An agent pass that ends as a handoff once its context passes the limit, as a stop would end it.
export const watchedPass = async ({
  agent,
  limit,
  signal,
  run,
  commits,
}: WatchedPassInput): Promise<Pass> => {
  const watch = contextWatch(limit, agent.parseLine);
  const cost = costWatch(agent.parseLine);
  const failure = failureWatch(agent.parseLine);
  const caps = capWatch(agent.parseLine);
  const read = (event: AgentEvent) => {
    watch.read(event);
    cost.read(event);
    failure.read(event);
    caps.read(event);
  };
  const costUsd = () => {
    const total = cost.total();
    return total === null ? {} : { costUsd: total };
  };
  try {
    const pass = await run({ signal: AbortSignal.any([signal, watch.signal]), read });
    const hit = caps.hit();
    if (hit !== null) {
      return { ...pass, completed: false, capped: hit.cap, ...costUsd() };
    }
    const failed = failure.message();
    if (failed !== null) {
      throw new Error(failed);
    }
    return { ...pass, contextSize: pass.contextSize ?? watch.size(), ...costUsd() };
  } catch (error) {
    const hit = caps.hit();
    if (hit !== null && !signal.aborted) {
      return {
        iterations: hit.iteration,
        commits: await commits(),
        completed: false,
        capped: hit.cap,
        contextSize: watch.size(),
        ...costUsd(),
      };
    }
    const crossed = watch.crossed();
    if (crossed === null || signal.aborted) {
      throw error;
    }
    return {
      iterations: crossed.iteration - 1,
      commits: await commits(),
      completed: false,
      handoff: true,
      contextSize: crossed.size,
      ...costUsd(),
    };
  }
};
