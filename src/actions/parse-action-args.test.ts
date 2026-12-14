import {
  parseContinueArgs,
  parseDiscardArgs,
  parseRetryArgs,
  parseRevertArgs,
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

  it('reads --note as given, quotes and newlines included', () => {
    const note = 'The "fixture" is stale.\nIt\'s in `test/fixtures`.';

    expect(parseContinueArgs(['run-a', '--note', note, '--iterations', '3'])).toEqual({
      runId: 'run-a',
      iterations: 3,
      note,
    });
  });

  it('reads a note that looks like a flag, before the id', () => {
    expect(parseContinueArgs(['--note', '--iterations', 'run-a'])).toEqual({
      runId: 'run-a',
      iterations: 10,
      note: '--iterations',
    });
  });

  it('passes an empty note on, for the action to refuse', () => {
    expect(parseContinueArgs(['run-a', '--note', ''])).toMatchObject({ note: '' });
  });

  it('refuses --note without a value', () => {
    expect(() => parseContinueArgs(['run-a', '--note'])).toThrow(
      'Usage: sandwright continue <run-id> [--iterations <n>] [--note <text>]',
    );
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
      'Usage: sandwright continue <run-id> [--iterations <n>] [--note <text>]',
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

describe('parseRevertArgs', () => {
  it('reads a run id', () => {
    expect(parseRevertArgs(['run-a'])).toEqual({ runId: 'run-a' });
  });

  it.each([[[]], [['a', 'b']], [['--yes']]])('refuses %j', (argv) => {
    expect(() => parseRevertArgs(argv)).toThrow('Usage: sandwright revert <run-id>');
  });
});

describe('parseRunsArgs', () => {
  const base = { json: false, next: false, stats: false, window: '7d', runId: null };

  it('reads --json', () => {
    expect(parseRunsArgs([])).toEqual(base);
    expect(parseRunsArgs(['--json'])).toEqual({ ...base, json: true });
  });

  it('reads --next, with or without --json', () => {
    expect(parseRunsArgs(['--next'])).toEqual({ ...base, next: true });
    expect(parseRunsArgs(['--json', '--next'])).toEqual({ ...base, json: true, next: true });
  });

  it('reads --stats over the last 7 days, or the --window asked for', () => {
    expect(parseRunsArgs(['--stats'])).toEqual({ ...base, stats: true });
    expect(parseRunsArgs(['--stats', '--window', '24h', '--json'])).toEqual({
      ...base,
      stats: true,
      window: '24h',
      json: true,
    });
    expect(parseRunsArgs(['--window', 'all', '--stats']).window).toBe('all');
  });

  it('reads one run id, to show that run', () => {
    expect(parseRunsArgs(['hpc5m0'])).toEqual({ ...base, runId: 'hpc5m0' });
  });

  it('reads one run id with --json', () => {
    expect(parseRunsArgs(['hpc5m0', '--json'])).toEqual({ ...base, json: true, runId: 'hpc5m0' });
  });

  it.each([
    [['--all']],
    [['a', 'b']],
    [['a', '--next']],
    [['--stats', 'a']],
    [['--stats', '--next']],
    [['--window', '7d']],
    [['--stats', '--window']],
    [['--stats', '--window', 'week']],
  ])('refuses %j', (argv) => {
    expect(() => parseRunsArgs(argv)).toThrow(
      'Usage: sandwright runs [<run-id>] [--json] | --next [--json] | --stats [--window 1h|24h|7d|all] [--json]',
    );
  });
});
