import { capOf } from './cap-of.ts';

describe('capOf', () => {
  it.each([
    ['error_max_turns', 'agent.maxTurns'],
    ['error_max_budget_usd', 'agent.maxBudgetUsd'],
  ])('names the cap a %s result hit', (subtype, cap) => {
    expect(capOf(JSON.stringify({ type: 'result', subtype }))).toBe(cap);
  });

  it('is null for a result that did not hit a cap', () => {
    expect(capOf(JSON.stringify({ type: 'result', subtype: 'success' }))).toBeNull();
    expect(capOf(JSON.stringify({ type: 'result', subtype: 'error_during_execution' }))).toBeNull();
  });

  it('is null for any other line', () => {
    expect(capOf(JSON.stringify({ type: 'assistant', subtype: 'error_max_turns' }))).toBeNull();
    expect(capOf('plain text')).toBeNull();
  });
});
