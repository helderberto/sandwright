import { passFacts, stoppedPass } from './pass-facts.ts';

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

const pass = { iterations: 1, commits: 1, completed: false };

describe('stoppedPass', () => {
  it('ends blocked with the reason the agent gave', () => {
    expect(stoppedPass({ ...pass, blocked: 'needs a key' })).toEqual({
      ended: 'blocked',
      outcome: { blocked: 'needs a key' },
    });
  });

  it('ends capped with the cap the agent hit', () => {
    expect(stoppedPass({ ...pass, capped: 'agent.maxTurns' })).toEqual({
      ended: 'capped',
      outcome: { capped: 'agent.maxTurns' },
    });
  });

  it('does not end a pass that is neither', () => {
    expect(stoppedPass({ ...pass, blocked: null })).toBeNull();
  });
});
