import { stepOf } from './step-of.ts';

const run = {
  task: 't',
  checks: [],
  maxIterations: 1,
  secrets: [],
  review: false,
  agent: 'claude-code',
  model: 'small',
  escalate: [{ agent: 'codex', model: 'big' }],
} as const;

describe('stepOf', () => {
  it('names the run agent and model, then the escalation step after a failed pass', () => {
    expect(stepOf({ run, failed: 0 })).toEqual({ agent: 'claude-code', model: 'small' });
    expect(stepOf({ run, failed: 1 })).toEqual({ agent: 'codex', model: 'big' });
  });

  it('names nothing for a run without an agent and model', () => {
    expect(stepOf({ run: { ...run, agent: undefined }, failed: 1 })).toEqual({});
  });
});
