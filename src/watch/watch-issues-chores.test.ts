import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Mock } from 'vitest';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { PickedIssue } from './types.ts';

const raw = (number: number) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: null,
});

const deps = { every: 'daily', brief: 'chores/deps.md' };
const docs = { every: 'weekly', brief: 'chores/docs.md' };

const setup = ({
  ready,
  limit,
  paused,
}: {
  ready: number[];
  limit: number;
  paused?: () => Promise<boolean>;
}) => {
  const controller = new AbortController();
  const gh: Mock<Exec> = vi.fn<Exec>(async () => JSON.stringify(ready.map(raw)));
  const started: string[] = [];
  const finish = vi.fn(() => controller.abort(new Error('Stopped')));
  const base = {
    labels: DEFAULT_LABEL_NAMES,
    gh,
    start: vi.fn(async ({ issue }: PickedIssue) => {
      started.push(`#${issue.number}`);
      finish();
      return 'done';
    }),
    succeeded: () => true,
    limit,
    pollMs: 1000,
    dailyBudgetMs: null,
    signal: controller.signal,
    warn: vi.fn(),
    sleep: async () => {
      await new Promise((resolve) => setImmediate(resolve));
      finish();
    },
    ...(paused === undefined ? {} : { paused }),
  };
  return { base, started, stop: finish };
};

describe('watchIssues, chores', () => {
  it('starts a due chore as its own run when the backlog is empty', async () => {
    const { base, started, stop } = setup({ ready: [], limit: 2 });
    const chores = {
      due: vi.fn(async () => [deps]),
      start: vi.fn(async (chore: { brief: string }) => {
        started.push(chore.brief);
        stop();
        return 'done';
      }),
    };

    await watchIssues({ ...base, chores });

    expect(started).toEqual(['chores/deps.md']);
  });

  it('gives a free slot to issues first, then to chores', async () => {
    const { base, started, stop } = setup({ ready: [1], limit: 2 });
    const chores = {
      due: vi.fn(async () => [deps, docs]),
      start: vi.fn(async (chore: { brief: string }) => {
        started.push(chore.brief);
        stop();
        return 'done';
      }),
    };

    await watchIssues({ ...base, chores });

    expect(started).toEqual(['#1', 'chores/deps.md']);
  });

  it('never starts a chore beyond the parallel limit', async () => {
    const { base, started } = setup({ ready: [1], limit: 1 });
    const chores = { due: vi.fn(async () => [deps]), start: vi.fn(async () => 'done') };

    await watchIssues({ ...base, chores });

    expect(started).toEqual(['#1']);
    expect(chores.start).not.toHaveBeenCalled();
  });

  it('starts no chore while paused, by the health gate or the daily budget', async () => {
    const { base } = setup({ ready: [], limit: 2, paused: async () => true });
    const chores = { due: vi.fn(async () => [deps]), start: vi.fn(async () => 'done') };

    await watchIssues({ ...base, chores });

    expect(chores.start).not.toHaveBeenCalled();
  });

  it('starts a chore once while its run is going, though it still reads as due', async () => {
    const controller = new AbortController();
    const { base } = setup({ ready: [], limit: 2 });
    const chores = {
      due: vi.fn(async () => [deps]),
      start: vi.fn(async () => {
        await new Promise((resolve) => controller.signal.addEventListener('abort', resolve));
        return 'done';
      }),
    };
    const sleep = vi.fn(async () => {
      await new Promise((resolve) => setImmediate(resolve));
      if (sleep.mock.calls.length === 3) {
        controller.abort();
      }
    });

    await watchIssues({ ...base, signal: controller.signal, sleep, chores });

    expect(chores.start).toHaveBeenCalledTimes(1);
  });

  it('warns and goes on when reading the due chores fails', async () => {
    const { base, started } = setup({ ready: [1], limit: 2 });
    const chores = {
      due: vi.fn(async () => {
        throw new Error('gh down');
      }),
      start: vi.fn(async () => 'done'),
    };

    await watchIssues({ ...base, chores });

    expect(started).toEqual(['#1']);
    expect(base.warn).toHaveBeenCalledWith(expect.stringContaining('gh down'));
  });
});

describe('watchIssues, chores that fail early', () => {
  it('tells the due check which chores it tried, so a failing one is not started each poll', async () => {
    const { base, stop } = setup({ ready: [], limit: 2 });
    const sleep = vi.fn(async () => {
      await new Promise((resolve) => setImmediate(resolve));
      if (sleep.mock.calls.length === 3) {
        stop();
      }
    });
    const due = vi.fn(async (attempts: readonly { brief: string }[]) =>
      attempts.some(({ brief }) => brief === deps.brief) ? [] : [deps],
    );
    const chores = {
      due,
      start: vi.fn(async () => {
        throw new Error('missing brief');
      }),
    };

    await watchIssues({ ...base, sleep, chores });

    expect(chores.start).toHaveBeenCalledTimes(1);
    expect(due).toHaveBeenLastCalledWith([expect.objectContaining({ brief: deps.brief })]);
  });
});
