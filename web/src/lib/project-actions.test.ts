import { makeRun } from '@/test-support/make-run';

import { liveBatch, runCommand, staleRuns } from './project-actions';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');

describe('runCommand', () => {
  it('runs the ready issues from the repo', () => {
    expect(runCommand({ repo: '/code/corpore', watch: false })).toBe(
      'cd /code/corpore && sandwright run --issues',
    );
  });

  it('adds --watch for the watch form', () => {
    expect(runCommand({ repo: '/code/corpore', watch: true })).toBe(
      'cd /code/corpore && sandwright run --issues --watch',
    );
  });

  it('quotes a path the shell would split', () => {
    expect(runCommand({ repo: "/code/my app's", watch: false })).toBe(
      `cd '/code/my app'\\''s' && sandwright run --issues`,
    );
  });
});

describe('staleRuns', () => {
  const failedAt = (finishedAt: string, overrides = {}) =>
    makeRun({ id: finishedAt, status: 'failed', finishedAt, ...overrides });

  it('picks runs needing attention that finished over 24 hours ago', () => {
    const old = failedAt('2026-12-06T11:00:00.000Z');
    const recent = failedAt('2026-12-06T13:00:00.000Z');

    expect(staleRuns({ runs: [old, recent], now: NOW })).toEqual([old]);
  });

  it('skips old runs that no longer need attention', () => {
    const resolved = failedAt('2026-12-01T11:00:00.000Z', {
      resolvedAt: '2026-12-02T11:00:00.000Z',
    });
    const done = makeRun({ finishedAt: '2026-12-01T11:00:00.000Z' });

    expect(staleRuns({ runs: [resolved, done], now: NOW })).toEqual([]);
  });
});

describe('liveBatch', () => {
  it('is the newest batch a run of can stop, with its live runs', () => {
    const runs = [
      makeRun({ id: 'a', batchId: 'old', status: 'running', allowedActions: ['stopBatch'] }),
      makeRun({
        id: 'b',
        batchId: 'new',
        status: 'running',
        queuedAt: '2026-12-07T11:00:00.000Z',
        allowedActions: ['stop', 'stopBatch'],
      }),
      makeRun({
        id: 'c',
        batchId: 'new',
        status: 'queued',
        queuedAt: '2026-12-07T11:00:00.000Z',
        allowedActions: ['stop', 'stopBatch'],
      }),
    ];

    expect(liveBatch(runs)).toEqual({ id: 'new', live: 2 });
  });

  it('is null while no batch runs', () => {
    expect(liveBatch([makeRun()])).toBeNull();
  });
});
