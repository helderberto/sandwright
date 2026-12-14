import { formatResult } from './format-result.ts';
import type { EvalOutcome, EvalResult } from './types.ts';

const outcome = (overrides: Partial<EvalOutcome> = {}): EvalOutcome => ({
  checksPassed: true,
  verdict: 'approve',
  reworkPasses: 0,
  costUsd: 1,
  durationMs: 60000,
  ...overrides,
});

const result = (version: string, trials: readonly EvalOutcome[]): EvalResult => ({
  version,
  at: '2026-12-05T10:00:00.000Z',
  stopped: null,
  cases: [{ issue: 12, trials }],
});

describe('formatResult', () => {
  it('scores checks, verdict, rework, cost and time per issue', () => {
    const lines = formatResult({
      current: result('0.47.0', [
        outcome(),
        outcome({
          checksPassed: false,
          verdict: 'changes',
          reworkPasses: 2,
          costUsd: 3,
          durationMs: 120000,
        }),
      ]),
      baseline: null,
    });
    expect(lines).toEqual([
      'sandwright 0.47.0, 2 trials over 1 issue. No earlier result to compare with.',
      '#12  checks 1/2  approved 1/2  rework 1.0  cost $2.00  time 1m30s',
    ]);
  });

  it('compares with the last baseline', () => {
    const lines = formatResult({
      current: result('0.47.0', [outcome({ costUsd: 2 })]),
      baseline: result('0.46.0', [outcome({ checksPassed: false, costUsd: 1 })]),
    });
    expect(lines).toEqual([
      'sandwright 0.47.0, 1 trial over 1 issue. Compared with 0.46.0.',
      '#12  checks 1/1 (was 0/1)  approved 1/1 (was 1/1)  rework 0.0 (was 0.0)  cost $2.00 (was $1.00)  time 1m00s (was 1m00s)',
    ]);
  });

  it('says why the eval stopped early', () => {
    const lines = formatResult({
      current: { ...result('0.47.0', [outcome()]), stopped: 'Budget of $5.00 spent.' },
      baseline: null,
    });
    expect(lines.at(-1)).toBe('Stopped early: Budget of $5.00 spent.');
  });
});
