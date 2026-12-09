import type { AgentEvent, AgentLine } from '#/agents';

// Follows the agent's stream for a failure it reports, which its exit code may not show.
export const failureWatch = (parse: (line: string) => AgentLine) => {
  const state = new Map<'message', string>();
  const read = (event: AgentEvent) => {
    const failure = event.type === 'raw' ? parse(event.line).failure : null;
    if (failure !== null) {
      state.set('message', failure);
    }
  };
  return { read, message: () => state.get('message') ?? null };
};
