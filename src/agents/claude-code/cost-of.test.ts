import { costOf } from './cost-of.ts';

const result = (cost: unknown) =>
  JSON.stringify({ type: 'result', subtype: 'success', total_cost_usd: cost });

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
