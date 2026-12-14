import { parseEvalArgs } from './parse-eval-args.ts';

const cwd = '/work/app';

describe('parseEvalArgs', () => {
  it('reads eval add with a run id', () => {
    expect(parseEvalArgs({ argv: ['add', 'hpc5m0'], cwd })).toEqual({
      action: 'add',
      runId: 'hpc5m0',
      repo: cwd,
    });
  });

  it('reads eval run with its defaults', () => {
    expect(parseEvalArgs({ argv: ['run'], cwd })).toEqual({
      action: 'run',
      repo: cwd,
      options: { trials: 3, budgetUsd: 20, stopAfterFailures: 3, only: [] },
    });
  });

  it('reads the subset, trials, budget, stop rule and repo', () => {
    const args = parseEvalArgs({
      argv: [
        'run',
        '--only',
        '12',
        '14',
        '--trials',
        '1',
        '--budget',
        '5',
        '--stop-after',
        '2',
        '--repo',
        '/other',
      ],
      cwd,
    });
    expect(args).toEqual({
      action: 'run',
      repo: '/other',
      options: { trials: 1, budgetUsd: 5, stopAfterFailures: 2, only: [12, 14] },
    });
  });

  it.each([
    [[], 'Usage'],
    [['add'], 'Usage'],
    [['run', '--trials', '0'], '--trials needs a whole number above 0'],
    [['run', '--budget', 'x'], '--budget needs a dollar amount above 0'],
    [['run', '--nope'], 'Unknown eval option: --nope'],
  ])('refuses %j', (argv, message) => {
    expect(() => parseEvalArgs({ argv, cwd })).toThrow(message);
  });
});
