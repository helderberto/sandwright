import { PLAN_WAIT } from '#/shared';
import { BLOCKED_SIGNAL, COMPLETE_SIGNAL } from './parse-blocked.ts';
import { PLAN_SIGNAL } from './parse-plan.ts';
import { passFrom } from './pass-from.ts';

const result = (completionSignal: string | undefined, stdout: string) => ({
  iterations: [{ contextWindow: { tokens: 900 } }],
  commits: [{ sha: 'a' }, { sha: 'b' }],
  completionSignal,
  stdout,
});

describe('passFrom', () => {
  it('is completed when the agent printed the completion signal', () => {
    expect(passFrom(result(COMPLETE_SIGNAL, 'Done.'))).toEqual({
      iterations: 1,
      commits: 2,
      completed: true,
      usage: undefined,
      proposal: null,
      blocked: null,
      needsYou: [],
      contextSize: 900,
    });
  });

  it('carries the author replies the agent printed', () => {
    expect(passFrom(result(COMPLETE_SIGNAL, '<replies>1: fixed</replies>')).replies).toEqual([
      { finding: 1, fixed: true, text: '' },
    ]);
  });

  it('is blocked, with the reason, when the agent printed <blocked>', () => {
    expect(passFrom(result(BLOCKED_SIGNAL, '<blocked> Needs a token.'))).toMatchObject({
      completed: false,
      blocked: 'Needs a token.',
    });
  });

  it('is blocked on its plan when the agent printed <plan>', () => {
    expect(passFrom(result(PLAN_SIGNAL, '<plan>\n1. Add it\n</plan>'))).toMatchObject({
      completed: false,
      blocked: `${PLAN_WAIT}1. Add it`,
    });
  });

  it('lists the criteria only a person can check', () => {
    const stdout = '<needs-you>\n- Run it on a Mac\n</needs-you>';
    expect(passFrom(result(COMPLETE_SIGNAL, stdout))).toMatchObject({
      completed: true,
      needsYou: ['Run it on a Mac'],
    });
  });

  it('is neither when its iterations ran out', () => {
    expect(passFrom(result(undefined, 'Working.'))).toMatchObject({
      completed: false,
      blocked: null,
    });
  });
});

describe('passFrom, the agent session', () => {
  const iterations = [{ sessionId: 'first' }, { sessionId: 'last' }, {}];

  it("is the latest iteration's that has one", () => {
    expect(passFrom({ ...result(undefined, ''), iterations }).sessionId).toBe('last');
  });

  it('is absent when no iteration has one', () => {
    expect(passFrom(result(undefined, ''))).not.toHaveProperty('sessionId');
  });
});
