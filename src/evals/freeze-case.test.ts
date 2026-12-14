import { runRecord } from '#/test-support';
import { freezeCase } from './freeze-case.ts';

const finished = runRecord({
  id: 'run-1',
  status: 'done',
  issue: { number: 12, title: 'Fix login' },
  base: { branch: 'main', sha: 'abc123' },
  startedAt: '2026-12-05T09:00:00.000Z',
  finishedAt: '2026-12-05T09:10:00.000Z',
  reviews: [
    { round: 1, at: 'x', verdict: 'changes', findings: [] },
    { round: 2, at: 'y', verdict: 'approve', findings: [] },
  ],
  passes: [
    {
      number: 1,
      reason: 'first',
      prompt: '',
      startedAt: 'a',
      endedAt: 'b',
      ended: null,
      contextSize: null,
      costUsd: 1,
    },
    {
      number: 2,
      reason: 'review-changes',
      prompt: '',
      startedAt: 'a',
      endedAt: 'b',
      ended: null,
      contextSize: null,
      costUsd: 0.5,
    },
  ],
});

describe('freezeCase', () => {
  it('freezes the issue, base commit and outcome of a done run', () => {
    expect(freezeCase({ record: finished, body: 'Login fails.' })).toEqual({
      ok: true,
      case: {
        issue: { number: 12, title: 'Fix login', body: 'Login fails.' },
        base: { sha: 'abc123', branch: 'main' },
        outcome: {
          checksPassed: true,
          verdict: 'approve',
          reworkPasses: 1,
          costUsd: 1.5,
          durationMs: 600000,
        },
        sourceRun: 'run-1',
      },
    });
  });

  it('refuses a run that has no issue', () => {
    const result = freezeCase({ record: { ...finished, issue: null }, body: '' });
    expect(result).toEqual({ ok: false, reason: 'Run run-1 has no issue to freeze.' });
  });

  it('refuses a run without a base commit', () => {
    const result = freezeCase({ record: { ...finished, base: null }, body: '' });
    expect(result).toEqual({ ok: false, reason: 'Run run-1 recorded no base commit.' });
  });

  it('refuses a run that has not finished done', () => {
    const result = freezeCase({ record: { ...finished, status: 'failed' }, body: '' });
    expect(result).toEqual({
      ok: false,
      reason: 'Run run-1 is failed: only a done run has a good outcome to freeze.',
    });
  });

  it('redacts secrets from the issue text, since the case is meant to be committed', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');

    const frozen = freezeCase({ record: finished, body: `Log in with ${token} please` });

    expect(frozen).toMatchObject({ ok: true });
    expect(JSON.stringify(frozen)).not.toContain(token);
    expect(frozen.ok && frozen.case.issue.body).toBe('Log in with *** please');
  });
});
