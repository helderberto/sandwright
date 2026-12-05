import { makeRun } from '@/test-support/make-run';

import { errorExcerpt, formatDuration, formatRelative, runDuration } from './format';

describe('formatDuration', () => {
  it.each([
    [0, '0s'],
    [999, '0s'],
    [42_000, '42s'],
    [65_000, '1m 05s'],
    [600_000, '10m 00s'],
    [3_723_000, '1h 02m'],
    [90_000_000, '1d 1h'],
  ])('formats %i ms as %s', (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected);
  });

  it('clamps negative durations to zero', () => {
    expect(formatDuration(-5000)).toBe('0s');
  });
});

describe('runDuration', () => {
  const now = Date.parse('2026-01-10T10:05:00.000Z');

  it('measures a running run up to now', () => {
    const run = makeRun({
      status: 'running',
      startedAt: '2026-01-10T10:00:00.000Z',
      finishedAt: null,
    });

    expect(runDuration(run, now)).toBe(300_000);
  });

  it('measures a finished run from start to finish', () => {
    const run = makeRun({
      startedAt: '2026-01-10T10:00:00.000Z',
      finishedAt: '2026-01-10T10:01:00.000Z',
    });

    expect(runDuration(run, now)).toBe(60_000);
  });

  it('has no duration before the run starts', () => {
    expect(
      runDuration(makeRun({ status: 'queued', startedAt: null, finishedAt: null }), now),
    ).toBeNull();
  });

  it('has no duration when a run ended without starting', () => {
    const run = makeRun({
      status: 'stopped',
      startedAt: null,
      finishedAt: '2026-01-10T10:01:00.000Z',
    });

    expect(runDuration(run, now)).toBeNull();
  });
});

describe('formatRelative', () => {
  const now = Date.parse('2026-01-10T12:00:00.000Z');

  it.each([
    ['2026-01-10T11:59:30.000Z', 'just now'],
    ['2026-01-10T11:55:00.000Z', '5m ago'],
    ['2026-01-10T09:00:00.000Z', '3h ago'],
    ['2026-01-08T12:00:00.000Z', '2d ago'],
  ])('describes %s as %s', (iso, expected) => {
    expect(formatRelative(iso, now)).toBe(expected);
  });
});

describe('errorExcerpt', () => {
  it('keeps the first line', () => {
    expect(errorExcerpt('Sandbox exited with 1\n  at stack')).toBe('Sandbox exited with 1');
  });

  it('shortens a long line', () => {
    const excerpt = errorExcerpt('x'.repeat(200), 20);

    expect(excerpt).toBe(`${'x'.repeat(19)}…`);
  });

  it('skips leading blank lines', () => {
    expect(errorExcerpt('\n\n  Rate limited  ')).toBe('Rate limited');
  });
});
