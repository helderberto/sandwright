import { runEval } from './run-eval.ts';
import type { EvalCase, EvalOutcome } from './types.ts';

const outcome = (overrides: Partial<EvalOutcome> = {}): EvalOutcome => ({
  checksPassed: true,
  verdict: 'approve',
  reworkPasses: 0,
  costUsd: 1,
  durationMs: 1000,
  ...overrides,
});

const caseFor = (number: number): EvalCase => ({
  issue: { number, title: `Issue ${number}`, body: '' },
  base: { sha: 'abc', branch: 'main' },
  outcome: outcome(),
  sourceRun: `run-${number}`,
});

const options = { trials: 2, budgetUsd: 100, stopAfterFailures: 5, only: [] as number[] };

describe('runEval', () => {
  it('replays each case for the given number of trials', async () => {
    const replay = vi.fn().mockResolvedValue(outcome());
    const result = await runEval({ cases: [caseFor(1), caseFor(2)], options, replay });
    expect(replay).toHaveBeenCalledTimes(4);
    expect(result.cases.map(({ issue, trials }) => [issue, trials.length])).toEqual([
      [1, 2],
      [2, 2],
    ]);
    expect(result.stopped).toBeNull();
  });

  it('replays only the subset named', async () => {
    const replay = vi.fn().mockResolvedValue(outcome());
    const result = await runEval({
      cases: [caseFor(1), caseFor(2)],
      options: { ...options, only: [2] },
      replay,
    });
    expect(result.cases.map(({ issue }) => issue)).toEqual([2]);
  });

  it('stops when the budget is spent', async () => {
    const replay = vi.fn().mockResolvedValue(outcome({ costUsd: 3 }));
    const result = await runEval({
      cases: [caseFor(1), caseFor(2)],
      options: { ...options, budgetUsd: 5 },
      replay,
    });
    expect(replay).toHaveBeenCalledTimes(2);
    expect(result.stopped).toBe('Budget of $5.00 spent.');
  });

  it('stops when a trial reports no cost, since the budget cannot be enforced', async () => {
    const replay = vi.fn().mockResolvedValue(outcome({ costUsd: null }));
    const result = await runEval({
      cases: [caseFor(1), caseFor(2)],
      options: { ...options, budgetUsd: 5 },
      replay,
    });
    expect(replay).toHaveBeenCalledTimes(1);
    expect(result.stopped).toBe(
      'The agent reported no cost, so the budget of $5.00 cannot be kept.',
    );
    expect(result.cases.map(({ trials }) => trials.length)).toEqual([1]);
  });

  it('stops after the allowed number of failed trials', async () => {
    const replay = vi.fn().mockResolvedValue(outcome({ checksPassed: false }));
    const result = await runEval({
      cases: [caseFor(1), caseFor(2)],
      options: { ...options, stopAfterFailures: 2 },
      replay,
    });
    expect(replay).toHaveBeenCalledTimes(2);
    expect(result.stopped).toBe('2 trials failed.');
  });
});
