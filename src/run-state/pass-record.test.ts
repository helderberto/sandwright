import { runRecord } from '#/test-support';
import { startedPass, withPasses } from './pass-record.ts';

const now = '2026-12-05T09:31:00.000Z';

describe('startedPass', () => {
  it('records the reason and prompt the runner gave, open until it ends', () => {
    expect(
      startedPass({
        start: { reason: 'check-failed', prompt: 'Fix the test.' },
        run: { number: 2, lineage: null, now },
      }),
    ).toEqual({
      number: 2,
      reason: 'check-failed',
      prompt: 'Fix the test.',
      startedAt: now,
      endedAt: null,
      ended: null,
      contextSize: null,
    });
  });

  it('records the agent and model the runner started the pass on', () => {
    const pass = startedPass({
      start: { reason: 'first', prompt: 'Fix.', agent: 'codex', model: 'gpt-x' },
      run: { number: 1, lineage: null, now },
    });

    expect(pass).toMatchObject({ agent: 'codex', model: 'gpt-x' });
  });

  it("records a continued run's first pass as a continue", () => {
    const pass = startedPass({
      start: { reason: 'first', prompt: 'Fix the login.' },
      run: { number: 1, lineage: { kind: 'continue', runId: 'sandwright-a-1' }, now },
    });

    expect(pass.reason).toBe('continue');
  });

  it("keeps a retried run's first pass a first pass", () => {
    const pass = startedPass({
      start: { reason: 'first', prompt: 'Fix the login.' },
      run: { number: 1, lineage: { kind: 'retry', runId: 'sandwright-a-1' }, now },
    });

    expect(pass.reason).toBe('first');
  });
});

describe('withPasses', () => {
  it('sets the passes, and the current pass to the last one started', () => {
    const passes = [
      {
        number: 1,
        reason: 'first',
        prompt: 'a',
        startedAt: now,
        endedAt: now,
        ended: 'done',
        contextSize: null,
      },
      {
        number: 2,
        reason: 'check-failed',
        prompt: 'b',
        startedAt: now,
        endedAt: null,
        ended: null,
        contextSize: null,
      },
    ] as const;

    expect(withPasses({ record: runRecord(), passes })).toEqual({
      ...runRecord(),
      currentPass: 2,
      passes,
    });
  });
});
