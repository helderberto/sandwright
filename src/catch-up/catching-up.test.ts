import type { Job, RunContext, Runner } from '#/shared';
import { catchingUp } from './catching-up.ts';

const job = (pull: number | null) =>
  ({
    pull: pull === null ? null : { number: pull, url: '', branch: 'sandwright/11-a' },
  }) as Job;

const context = (signal = new AbortController().signal) => ({ signal }) as RunContext;

const stale = [{ pull: 21, base: 'main', reason: 'conflicts in src/a.ts', issues: [11] }];

describe('catchingUp', () => {
  it('passes a finished catch-up through', async () => {
    const runner = vi.fn<Runner>(async () => ({ commits: 1, completed: true }));

    await expect(catchingUp({ runner, stale })(job(21), context())).resolves.toEqual({
      commits: 1,
      completed: true,
    });
  });

  it('names the files or check when a catch-up ends short', async () => {
    const runner = vi.fn<Runner>(async () => ({ commits: 0, completed: false }));

    await expect(catchingUp({ runner, stale })(job(21), context())).rejects.toThrow(
      "Couldn't catch up with main: conflicts in src/a.ts",
    );
  });

  it('names them when a catch-up fails', async () => {
    const runner = vi.fn<Runner>(async () => {
      throw new Error('PR still conflicts with main: src/a.ts');
    });

    await expect(catchingUp({ runner, stale })(job(21), context())).rejects.toThrow(
      "Couldn't catch up with main: conflicts in src/a.ts",
    );
  });

  it('keeps the error of a stopped catch-up', async () => {
    const controller = new AbortController();
    controller.abort();
    const runner = vi.fn<Runner>(async () => {
      throw new Error('Stopped with Ctrl-C');
    });

    await expect(
      catchingUp({ runner, stale })(job(21), context(controller.signal)),
    ).rejects.toThrow('Stopped with Ctrl-C');
  });

  it('leaves other runs alone', async () => {
    const runner = vi.fn<Runner>(async () => ({ commits: 0, completed: false }));

    await expect(catchingUp({ runner, stale })(job(null), context())).resolves.toEqual({
      commits: 0,
      completed: false,
    });
  });
});
