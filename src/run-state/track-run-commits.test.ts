import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({ status: 'queued', startedAt: null, finishedAt: null, commits: null });

describe('trackRun, the commit count of a run that ends without an outcome', () => {
  it('records the commits of a stopped run', async () => {
    const stop = new AbortController();
    const readCommits = vi.fn(async () => 11);

    const tracked = await trackRun(
      { record, save: async () => {}, signal: stop.signal, readCommits },
      async () => {
        stop.abort(new Error('Stopped'));
        throw new Error('Stopped');
      },
    );

    expect(readCommits).toHaveBeenCalledWith(expect.objectContaining({ branch: record.branch }));
    expect(tracked.record.status).toBe('stopped');
    expect(tracked.record.commits).toBe(11);
  });

  it('leaves the count null when git cannot tell', async () => {
    const stop = new AbortController();
    const readCommits = vi.fn(async () => {
      throw new Error('git broke');
    });

    const tracked = await trackRun(
      { record, save: async () => {}, signal: stop.signal, readCommits },
      async () => {
        stop.abort(new Error('Stopped'));
        throw new Error('Stopped');
      },
    );

    expect(tracked.record.status).toBe('stopped');
    expect(tracked.record.commits).toBeNull();
  });

  it('keeps the outcome count of a run that finishes', async () => {
    const readCommits = vi.fn(async () => 99);

    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal, readCommits },
      async () => ({ commits: 2, completed: true }),
    );

    expect(tracked.record.commits).toBe(2);
    expect(readCommits).not.toHaveBeenCalled();
  });
});
