import { runQueue } from './run-queue.ts';
import type { QueuedBatch, QueueRunnerDeps } from './types.ts';

const batch = ({ id, argv }: { id: string; argv: readonly string[] }): QueuedBatch => ({
  id,
  repo: '/code/app',
  argv,
  addedAt: '2026-12-08T00:00:00.000Z',
});

const fakeDeps = (queued: readonly QueuedBatch[]) => {
  const state = { queued, clock: 0 };
  const events: string[] = [];
  const tick = () => {
    state.clock += 1;
    return state.clock;
  };
  const deps: QueueRunnerDeps = {
    next: async () => state.queued[0] ?? null,
    remove: async (id) => {
      state.queued = state.queued.filter((entry) => entry.id !== id);
    },
    updateDefault: async () => {
      events.push(`update@${tick()}`);
    },
    runForeground: async (argv) => {
      events.push(`start ${argv.join(' ')}@${tick()}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
      events.push(`end ${argv.join(' ')}@${tick()}`);
    },
    startDetached: async (argv) => {
      events.push(`start ${argv.join(' ')}@${tick()}`);
      return 99;
    },
    isAlive: () => false,
    sleep: async () => undefined,
    log: () => undefined,
  };
  return { deps, events, state };
};

describe('runQueue', () => {
  it('runs queued batches one after the other, never together', async () => {
    const { deps, events } = fakeDeps([
      batch({ id: 'a', argv: ['run', '--issues', '160'] }),
      batch({ id: 'b', argv: ['run', '--issues', '161'] }),
    ]);

    await runQueue(deps);

    expect(events).toEqual([
      'update@1',
      'start run --issues 160@2',
      'end run --issues 160@3',
      'update@4',
      'start run --issues 161@5',
      'end run --issues 161@6',
    ]);
  });

  it('waits for a continued run to end before the next batch starts', async () => {
    const { deps, events } = fakeDeps([
      batch({ id: 'a', argv: ['continue', 'sandwright-1-x-20261208-0000'] }),
      batch({ id: 'b', argv: ['run', '--pr', '7'] }),
    ]);
    const alive = { polls: 3 };

    await runQueue({
      ...deps,
      isAlive: (pid) => {
        expect(pid).toBe(99);
        alive.polls -= 1;
        return alive.polls >= 0;
      },
      sleep: async () => {
        events.push('poll');
      },
    });

    expect(events).toEqual([
      'update@1',
      'start continue sandwright-1-x-20261208-0000@2',
      'poll',
      'poll',
      'poll',
      'update@3',
      'start run --pr 7@4',
      'end run --pr 7@5',
    ]);
  });

  it('takes each batch off the queue as it starts, so the list shows only pending ones', async () => {
    const { deps, state } = fakeDeps([batch({ id: 'a', argv: ['run', '--issues', '1'] })]);
    const seen: (readonly string[])[] = [];

    await runQueue({
      ...deps,
      runForeground: async () => {
        seen.push(state.queued.map(({ id }) => id));
      },
    });

    expect(seen).toEqual([[]]);
  });

  it('goes on to the next batch when one fails, or updating the default branch does', async () => {
    const { deps, events } = fakeDeps([
      batch({ id: 'a', argv: ['run', '--issues', '1'] }),
      batch({ id: 'b', argv: ['run', '--issues', '2'] }),
    ]);
    const lines: string[] = [];

    await runQueue({
      ...deps,
      updateDefault: async () => {
        throw new Error('not a fast-forward');
      },
      runForeground: async (argv) => {
        events.push(argv.join(' '));
        if (argv.includes('1')) {
          throw new Error('crashed');
        }
      },
      log: (line) => lines.push(line),
    });

    expect(events).toEqual(['run --issues 1', 'run --issues 2']);
    expect(lines).toEqual(expect.arrayContaining([expect.stringContaining('not a fast-forward')]));
    expect(lines).toEqual(expect.arrayContaining([expect.stringContaining('crashed')]));
  });

  it('moves on when continue refuses to start', async () => {
    const { deps, events } = fakeDeps([
      batch({ id: 'a', argv: ['continue', 'gone'] }),
      batch({ id: 'b', argv: ['run', '--issues', '2'] }),
    ]);

    await runQueue({ ...deps, startDetached: async () => null });

    expect(events.at(-1)).toBe('end run --issues 2@4');
  });
});
