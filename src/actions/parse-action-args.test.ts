import {
  parseContinueArgs,
  parseDiscardArgs,
  parseRetryArgs,
  parseRunsArgs,
  parseStopArgs,
} from './parse-action-args.ts';

describe('parseStopArgs', () => {
  it('reads a run id', () => {
    expect(parseStopArgs(['run-a'])).toEqual({ runId: 'run-a' });
  });

  it('reads a batch id', () => {
    expect(parseStopArgs(['--batch', '20261205-0930'])).toEqual({ batchId: '20261205-0930' });
  });

  it.each([[[]], [['--batch']], [['a', 'b']], [['--force', 'a']]])('refuses %j', (argv) => {
    expect(() => parseStopArgs(argv)).toThrow(
      'Usage: sandwright stop <run-id>, or sandwright stop --batch <batch-id>',
    );
  });
});

describe('parseRetryArgs', () => {
  it('reads a run id', () => {
    expect(parseRetryArgs(['run-a'])).toEqual({ runId: 'run-a' });
  });

  it.each([[[]], [['a', 'b']], [['--yes']]])('refuses %j', (argv) => {
    expect(() => parseRetryArgs(argv)).toThrow('Usage: sandwright retry <run-id>');
  });
});

describe('parseContinueArgs', () => {
  it('reads a run id, with the default iterations', () => {
    expect(parseContinueArgs(['run-a'])).toEqual({ runId: 'run-a', iterations: 10 });
  });

  it('reads --iterations, before or after the id', () => {
    expect(parseContinueArgs(['run-a', '--iterations', '4'])).toEqual({
      runId: 'run-a',
      iterations: 4,
    });
    expect(parseContinueArgs(['--iterations', '4', 'run-a'])).toEqual({
      runId: 'run-a',
      iterations: 4,
    });
  });

  it.each([
    [['run-a', '--iterations', '0']],
    [['run-a', '--iterations', 'x']],
    [['run-a', '--iterations']],
  ])('refuses %j', (argv) => {
    expect(() => parseContinueArgs(argv)).toThrow('--iterations needs a whole number of 1 or more');
  });

  it.each([[[]], [['a', 'b']], [['run-a', '--yes']]])('refuses %j', (argv) => {
    expect(() => parseContinueArgs(argv)).toThrow(
      'Usage: sandwright continue <run-id> [--iterations <n>]',
    );
  });
});

describe('parseDiscardArgs', () => {
  it('reads a run id, as a dry run', () => {
    expect(parseDiscardArgs(['run-a'])).toEqual({ runId: 'run-a', yes: false });
  });

  it('reads --yes', () => {
    expect(parseDiscardArgs(['--yes', 'run-a'])).toEqual({ runId: 'run-a', yes: true });
  });

  it.each([[[]], [['a', 'b']], [['run-a', '--force']]])('refuses %j', (argv) => {
    expect(() => parseDiscardArgs(argv)).toThrow('Usage: sandwright discard <run-id> [--yes]');
  });
});

describe('parseRunsArgs', () => {
  it('reads --json', () => {
    expect(parseRunsArgs([])).toEqual({ json: false, next: false, runId: null });
    expect(parseRunsArgs(['--json'])).toEqual({ json: true, next: false, runId: null });
  });

  it('reads --next, with or without --json', () => {
    expect(parseRunsArgs(['--next'])).toEqual({ json: false, next: true, runId: null });
    expect(parseRunsArgs(['--json', '--next'])).toEqual({ json: true, next: true, runId: null });
  });

  it('reads one run id, to show that run', () => {
    expect(parseRunsArgs(['hpc5m0'])).toEqual({ json: false, next: false, runId: 'hpc5m0' });
  });

  it.each([[['--all']], [['a', 'b']], [['a', '--json']], [['a', '--next']]])(
    'refuses %j',
    (argv) => {
      expect(() => parseRunsArgs(argv)).toThrow(
        'Usage: sandwright runs [<run-id> | --json | --next [--json]]',
      );
    },
  );
});
