import type { AgentEvent, AgentLine } from '#/agents';
import type { ContextLimit } from '#/shared';
import { CONTEXT_WINDOW, LONG_CONTEXT_WINDOW, LONG_CONTEXT_SUFFIX } from './constants.ts';

// Claude Code reports no window size: a [1m] model has the long one.
const windowOf = (model: string) =>
  model.endsWith(LONG_CONTEXT_SUFFIX) ? LONG_CONTEXT_WINDOW : CONTEXT_WINDOW;

export const limitTokens = ({ limit, model }: { limit: ContextLimit; model: string }) =>
  'tokens' in limit ? limit.tokens : Math.floor((windowOf(model) * limit.percent) / 100);

export const jobLimit = ({ limit, model }: { limit: ContextLimit | undefined; model: string }) =>
  limit === undefined ? null : limitTokens({ limit, model });

export interface Crossing {
  readonly iteration: number;
  readonly size: number;
}

// Follows a pass's context size from the agent's stream. Past the limit, it aborts its signal.
export const contextWatch = (limit: number | null, parse: (line: string) => AgentLine) => {
  const controller = new AbortController();
  // The stream arrives one line at a time: a local map holds the latest.
  const state = new Map<'size', number | null>([['size', null]]);
  const iteration = new Map<'current', number>([['current', 1]]);
  const crossing = new Map<'at', Crossing>();
  const read = (event: AgentEvent) => {
    if (event.iteration !== iteration.get('current')) {
      iteration.set('current', event.iteration);
      state.set('size', null);
    }
    const size = event.type === 'raw' ? parse(event.line).contextSize : null;
    if (size === null) {
      return;
    }
    state.set('size', size);
    if (limit !== null && size > limit && !crossing.has('at')) {
      crossing.set('at', { iteration: event.iteration, size });
      controller.abort(new Error(`context passed ${limit} tokens`));
    }
  };
  return {
    read,
    signal: controller.signal,
    size: () => state.get('size') ?? null,
    crossed: () => crossing.get('at') ?? null,
  };
};
