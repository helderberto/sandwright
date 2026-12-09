import { claudeCode, codex, type AgentEvent } from '#/agents';
import { watchedPass } from './watched-pass.ts';

const usage = (input: number, iteration = 1): AgentEvent => ({
  type: 'raw',
  line: JSON.stringify({ type: 'assistant', message: { usage: { input_tokens: input } } }),
  iteration,
  timestamp: new Date(),
});

const result = (cost: number, iteration = 1): AgentEvent => ({
  type: 'raw',
  line: JSON.stringify({ type: 'result', total_cost_usd: cost }),
  iteration,
  timestamp: new Date(),
});

// A fake session: streams the events, then waits for its signal, as an agent still working would.
const agent =
  (events: readonly AgentEvent[]) =>
  async ({ signal, read }: { signal: AbortSignal; read: (event: AgentEvent) => void }) => {
    events.forEach(read);
    signal.throwIfAborted();
    return { iterations: 1, commits: 1, completed: true };
  };

describe('watchedPass', () => {
  it('ends the pass as a handoff once the context passes the limit', async () => {
    const pass = await watchedPass({
      limit: 100_000,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: agent([usage(50_000, 2), usage(120_000, 2), usage(130_000, 2)]),
      commits: async () => 3,
    });

    expect(pass).toEqual({
      iterations: 1,
      commits: 3,
      completed: false,
      handoff: true,
      contextSize: 120_000,
    });
  });

  it('keeps a pass under the limit, with its last context size', async () => {
    const pass = await watchedPass({
      limit: 100_000,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: agent([usage(50_000), usage(80_000)]),
      commits: async () => 0,
    });

    expect(pass).toEqual({ iterations: 1, commits: 1, completed: true, contextSize: 80_000 });
  });

  it('has no context size when the agent reports no usage', async () => {
    const pass = await watchedPass({
      limit: 100_000,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: agent([{ type: 'text', message: 'Hi', iteration: 1, timestamp: new Date() }]),
      commits: async () => 0,
    });

    expect(pass.contextSize).toBeNull();
  });

  it("records the pass's cost, summed over its iterations", async () => {
    const pass = await watchedPass({
      limit: null,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: agent([result(0.5), result(0.25, 2)]),
      commits: async () => 0,
    });

    expect(pass.costUsd).toBe(0.75);
  });

  it('records the cost of the iterations before a handoff', async () => {
    const pass = await watchedPass({
      limit: 100_000,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: agent([result(0.5), usage(120_000, 2)]),
      commits: async () => 0,
    });

    expect(pass).toMatchObject({ handoff: true, costUsd: 0.5 });
  });

  it('has no cost when the agent reports none', async () => {
    const pass = await watchedPass({
      limit: null,
      agent: claudeCode,
      signal: new AbortController().signal,
      run: agent([usage(50_000)]),
      commits: async () => 0,
    });

    expect(pass).not.toHaveProperty('costUsd');
  });

  it('lets a stop through, even past the limit', async () => {
    const stop = new AbortController();
    stop.abort(new Error('stopped'));

    await expect(
      watchedPass({
        limit: 100_000,
        agent: claudeCode,
        signal: stop.signal,
        run: agent([usage(120_000)]),
        commits: async () => 0,
      }),
    ).rejects.toThrow('stopped');
  });

  it("lets the agent's own error through", async () => {
    await expect(
      watchedPass({
        limit: 100_000,
        agent: claudeCode,
        signal: new AbortController().signal,
        run: async () => {
          throw new Error('idle timeout');
        },
        commits: async () => 0,
      }),
    ).rejects.toThrow('idle timeout');
  });

  describe('with Codex', () => {
    const codexLine = (event: object, iteration = 1): AgentEvent => ({
      type: 'raw',
      line: JSON.stringify(event),
      iteration,
      timestamp: new Date(),
    });

    it('fails a pass that reports turn.failed, with its message, though the agent exited', async () => {
      await expect(
        watchedPass({
          limit: null,
          agent: codex,
          signal: new AbortController().signal,
          run: agent([codexLine({ type: 'turn.failed', error: { message: 'rate limited' } })]),
          commits: async () => 0,
        }),
      ).rejects.toThrow('rate limited');
    });

    it('fails a pass that reports an error event', async () => {
      await expect(
        watchedPass({
          limit: null,
          agent: codex,
          signal: new AbortController().signal,
          run: agent([codexLine({ type: 'error', message: 'stream broke' })]),
          commits: async () => 0,
        }),
      ).rejects.toThrow('stream broke');
    });

    it("takes the last turn's usage as the context size, never a sum", async () => {
      const pass = await watchedPass({
        limit: null,
        agent: codex,
        signal: new AbortController().signal,
        run: agent([
          codexLine({ type: 'turn.completed', usage: { input_tokens: 40_000 } }),
          codexLine({ type: 'turn.completed', usage: { input_tokens: 55_000 } }),
        ]),
        commits: async () => 0,
      });

      expect(pass.contextSize).toBe(55_000);
    });
  });
});
