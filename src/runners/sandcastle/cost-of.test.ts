import type { AgentStreamEvent } from '@ai-hero/sandcastle';
import { costOf, costWatch } from './cost-of.ts';

const result = (cost: unknown) =>
  JSON.stringify({ type: 'result', subtype: 'success', total_cost_usd: cost });

const raw = (line: string): AgentStreamEvent => ({
  type: 'raw',
  line,
  iteration: 1,
  timestamp: new Date(),
});

describe('costOf', () => {
  it("reads Claude Code's total_cost_usd from its result line", () => {
    expect(costOf(result(0.42))).toBe(0.42);
  });

  it.each([
    ['not JSON', 'Running npm test'],
    ['an assistant message', JSON.stringify({ type: 'assistant', total_cost_usd: 1 })],
    ['a result without a cost', JSON.stringify({ type: 'result' })],
    ['a cost that is not a number', result('1.2')],
  ])('reads no cost from %s', (_, line) => {
    expect(costOf(line)).toBeNull();
  });
});

describe('costWatch', () => {
  it("sums each iteration's cost", () => {
    const watch = costWatch();
    [raw(result(0.5)), raw('text'), raw(result(0.25))].forEach(watch.read);

    expect(watch.total()).toBe(0.75);
  });

  it('has no total when the agent reports no cost', () => {
    const watch = costWatch();
    watch.read({ type: 'text', message: 'Hi', iteration: 1, timestamp: new Date() });

    expect(watch.total()).toBeNull();
  });
});
