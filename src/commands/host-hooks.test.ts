import { withHostHooks } from './host-hooks.ts';

const hooks = { beforeRun: ['createdb a', 'seed a'], afterRun: ['dropdb a'] };

const setup = () => {
  const events = vi.fn();
  return {
    events,
    run: vi.fn(async (command: string) => {
      events(command);
    }),
    warn: vi.fn(),
  };
};

describe('withHostHooks', () => {
  it('runs setup in order, then the work, then teardown', async () => {
    const { events, run, warn } = setup();

    const result = await withHostHooks({ hooks, run, warn }, async () => {
      events('work');
      return 7;
    });

    expect(result).toBe(7);
    expect(events.mock.calls.flat()).toEqual(['createdb a', 'seed a', 'work', 'dropdb a']);
  });

  it('runs teardown when the work fails', async () => {
    const { events, run, warn } = setup();

    await expect(
      withHostHooks({ hooks, run, warn }, () => Promise.reject(new Error('boom'))),
    ).rejects.toThrow('boom');

    expect(events).toHaveBeenLastCalledWith('dropdb a');
  });

  it('runs teardown when the run is stopped', async () => {
    const { events, run, warn } = setup();
    const stop = new AbortController();

    await expect(
      withHostHooks({ hooks, run, warn }, async () => {
        stop.abort(new Error('Stopped'));
        throw stop.signal.reason;
      }),
    ).rejects.toThrow('Stopped');

    expect(events).toHaveBeenLastCalledWith('dropdb a');
  });

  it('skips the work and still tears down when setup fails', async () => {
    const { events, warn } = setup();
    const run = vi.fn(async (command: string) => {
      events(command);
      if (command === 'createdb a') {
        throw new Error('no postgres');
      }
    });
    const work = vi.fn(async () => 1);

    await expect(withHostHooks({ hooks, run, warn }, work)).rejects.toThrow('no postgres');

    expect(work).not.toHaveBeenCalled();
    expect(events.mock.calls.flat()).toEqual(['createdb a', 'dropdb a']);
  });

  it('warns instead of failing when teardown fails', async () => {
    const { run, warn } = setup();
    run.mockImplementation(async (command: string) => {
      if (command === 'dropdb a') {
        throw new Error('db busy');
      }
    });

    await expect(withHostHooks({ hooks, run, warn }, async () => 'ok')).resolves.toBe('ok');

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('db busy'));
  });

  it('just runs the work when there are no hooks', async () => {
    const { run, warn } = setup();

    await expect(
      withHostHooks({ hooks: { beforeRun: [], afterRun: [] }, run, warn }, async () => 3),
    ).resolves.toBe(3);

    expect(run).not.toHaveBeenCalled();
  });
});
