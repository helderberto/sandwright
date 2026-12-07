import type { AgentStreamEvent } from '@ai-hero/sandcastle';
import { contextWatch } from './context-watch.ts';
import type { Pass } from './types.ts';

interface WatchedPassInput {
  // In tokens. Null means no limit: the pass only reads its context size.
  readonly limit: number | null;
  readonly signal: AbortSignal;
  // Runs the agent with the pass's signal, sending each stream event to read.
  readonly run: (pass: {
    signal: AbortSignal;
    read: (event: AgentStreamEvent) => void;
  }) => Promise<Pass>;
  // The commits the agent made in a pass cut short, which Sandcastle can't report.
  readonly commits: () => Promise<number>;
}

// An agent pass that ends as a handoff once its context passes the limit, as a stop would end it.
export const watchedPass = async ({
  limit,
  signal,
  run,
  commits,
}: WatchedPassInput): Promise<Pass> => {
  const watch = contextWatch(limit);
  try {
    const pass = await run({ signal: AbortSignal.any([signal, watch.signal]), read: watch.read });
    return { ...pass, contextSize: pass.contextSize ?? watch.size() };
  } catch (error) {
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
    };
  }
};
