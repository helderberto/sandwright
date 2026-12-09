import { passFacts } from './pass-facts.ts';

describe('passFacts', () => {
  it('keeps what the pass reported', () => {
    expect(passFacts({ contextSize: 900, costUsd: 0.4, sessionId: 'abc-123' })).toEqual({
      contextSize: 900,
      costUsd: 0.4,
      sessionId: 'abc-123',
    });
  });

  it('leaves out the cost and session it did not, and nulls the context', () => {
    expect(passFacts({})).toStrictEqual({ contextSize: null });
  });
});
