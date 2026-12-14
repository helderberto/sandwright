import { claudeCode, type AgentEvent } from '#/agents';
import { watchedPass } from './watched-pass.ts';

const agent =
  (events: readonly AgentEvent[]) =>
  async ({ signal, read }: { signal: AbortSignal; read: (event: AgentEvent) => void }) => {
    events.forEach(read);
    signal.throwIfAborted();
    return { iterations: 1, commits: 1, completed: true };
  };

describe('watchedPass, when the agent hits its own cap', () => {
  const capped = (cap: string): AgentEvent => ({
    type: 'raw',
    line: JSON.stringify({ type: 'result', subtype: cap, is_error: true, total_cost_usd: 0.4 }),
    iteration: 1,
    timestamp: new Date(),
  });

  it('ends the pass as capped, naming the cap, when the agent then fails', async () => {
    const pass = await watchedPass({
      limit: null,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: async ({ read }) => {
        read(capped('error_max_turns'));
        throw new Error('claude exited with code 1');
      },
      commits: async () => 2,
    });

    expect(pass).toMatchObject({
      completed: false,
      commits: 2,
      capped: 'agent.maxTurns',
      costUsd: 0.4,
    });
  });

  it('ends the pass as capped when the agent exits cleanly', async () => {
    const pass = await watchedPass({
      limit: null,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: agent([capped('error_max_budget_usd')]),
      commits: async () => 1,
    });

    expect(pass).toMatchObject({ completed: false, capped: 'agent.maxBudgetUsd' });
  });

  it('still lets a stop through', async () => {
    const stop = new AbortController();
    stop.abort(new Error('stopped'));

    await expect(
      watchedPass({
        limit: null,
        agent: claudeCode,
        signal: stop.signal,
        run: agent([capped('error_max_turns')]),
        commits: async () => 0,
      }),
    ).rejects.toThrow('stopped');
  });
});
