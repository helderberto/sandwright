import { parseResolveArgs, parseUnresolveArgs } from './parse-resolve-args.ts';

const USAGE =
  'Usage: sandwright resolve <run-id...>, --batch <batch-id> or --failed-before <time>, with [--reason "<text>"]';

describe('parseResolveArgs', () => {
  it('reads one or more run ids', () => {
    expect(parseResolveArgs(['run-a'])).toEqual({ runIds: ['run-a'], reason: null });
    expect(parseResolveArgs(['run-a', 'run-b'])).toEqual({
      runIds: ['run-a', 'run-b'],
      reason: null,
    });
  });

  it('reads a batch id', () => {
    expect(parseResolveArgs(['--batch', '20261205-0930'])).toEqual({
      batchId: '20261205-0930',
      reason: null,
    });
  });

  it('reads --failed-before as a duration', () => {
    expect(parseResolveArgs(['--failed-before', '2h'])).toEqual({
      failedBeforeMs: 2 * 60 * 60 * 1000,
      reason: null,
    });
  });

  it('reads --reason, quotes and all, before or after the rest', () => {
    expect(parseResolveArgs(['run-a', '--reason', 'fixed in "0.10.1", it\'s done'])).toEqual({
      runIds: ['run-a'],
      reason: 'fixed in "0.10.1", it\'s done',
    });
    expect(parseResolveArgs(['--reason', 'fixed in 0.10.1', '--batch', 'b-1'])).toEqual({
      batchId: 'b-1',
      reason: 'fixed in 0.10.1',
    });
    expect(parseResolveArgs(['--failed-before', '30m', '--reason', '--sandbox bug'])).toEqual({
      failedBeforeMs: 30 * 60 * 1000,
      reason: '--sandbox bug',
    });
  });

  it('refuses an empty or missing reason', () => {
    expect(() => parseResolveArgs(['run-a', '--reason', ' '])).toThrow('--reason needs a text');
    expect(() => parseResolveArgs(['run-a', '--reason'])).toThrow('--reason needs a text');
  });

  it('refuses an invalid duration', () => {
    expect(() => parseResolveArgs(['--failed-before', 'soon'])).toThrow('Invalid duration "soon"');
  });

  it.each([
    [[]],
    [['--batch']],
    [['--batch', 'a', 'b']],
    [['--failed-before']],
    [['--failed-before', '2h', 'run-a']],
    [['--batch', 'a', '--failed-before', '2h']],
    [['run-a', '--force']],
  ])('refuses %j', (argv) => {
    expect(() => parseResolveArgs(argv)).toThrow(USAGE);
  });
});

describe('parseUnresolveArgs', () => {
  it('reads a run id', () => {
    expect(parseUnresolveArgs(['run-a'])).toEqual({ runId: 'run-a' });
  });

  it.each([[[]], [['a', 'b']], [['--reason', 'x']]])('refuses %j', (argv) => {
    expect(() => parseUnresolveArgs(argv)).toThrow('Usage: sandwright unresolve <run-id>');
  });
});
