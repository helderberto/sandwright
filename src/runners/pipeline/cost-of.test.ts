import { claudeCode, type AgentEvent } from '#/agents';
import { costWatch } from './cost-of.ts';

const result = (cost: unknown) =>
  JSON.stringify({ type: 'result', subtype: 'success', total_cost_usd: cost });

const raw = (line: string): AgentEvent => ({
  type: 'raw',
  line,
  iteration: 1,
  timestamp: new Date(),
});

describe('costWatch', () => {
  it("sums each iteration's cost", () => {
    const watch = costWatch(claudeCode.parseLine);
    [raw(result(0.5)), raw('text'), raw(result(0.25))].forEach(watch.read);

    expect(watch.total()).toBe(0.75);
  });

  it('has no total when the agent reports no cost', () => {
    const watch = costWatch(claudeCode.parseLine);
    watch.read({ type: 'text', message: 'Hi', iteration: 1, timestamp: new Date() });

    expect(watch.total()).toBeNull();
  });
});
