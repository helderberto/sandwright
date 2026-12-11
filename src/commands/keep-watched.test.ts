import { keepWatched } from './keep-watched.ts';

const project = (repo: string) => ({ repo });

const ticks = (answers: readonly boolean[]) => {
  const left = [...answers];
  return async () => left.shift() ?? false;
};

describe('keepWatched', () => {
  it('takes back a repo once the watch it was left to is gone', async () => {
    const start = vi.fn(async () => undefined);
    const log = vi.fn();
    const live = [['/w/a', '/w/b'], ['/w/b'], ['/w/b']];

    await keepWatched({
      deferred: [project('/w/a'), project('/w/b')],
      liveRepos: async () => live.shift() ?? [],
      start,
      log,
      wait: ticks([true, true, true]),
    });

    expect(start).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledWith(project('/w/a'));
    expect(log).toHaveBeenCalledWith('/w/a: its watch stopped. Watching it here.');
  });

  it('leaves a repo with its watch while that watch lives', async () => {
    const start = vi.fn(async () => undefined);

    await keepWatched({
      deferred: [project('/w/a')],
      liveRepos: async () => ['/w/a'],
      start,
      log: vi.fn(),
      wait: ticks([true, true]),
    });

    expect(start).not.toHaveBeenCalled();
  });

  it('waits on the batches it took back once every repo is its own', async () => {
    const finished = vi.fn();
    const start = vi.fn(async () => {
      finished();
    });

    await keepWatched({
      deferred: [project('/w/a')],
      liveRepos: async () => [],
      start,
      log: vi.fn(),
      wait: ticks([true]),
    });

    expect(finished).toHaveBeenCalled();
  });
});
