import type { Exec } from '#/exec';
import { runRecord } from '#/test-support';
import { dueChoresFor, nextChoreFor } from './due-chores-for.ts';

const chores = [{ every: 'daily', brief: 'chores/deps.md' }];
const now = new Date('2026-03-11T15:20:00');

describe('dueChoresFor', () => {
  it('reads nothing from GitHub when the project has no chores', async () => {
    const gh = vi.fn<Exec>();

    expect(
      await dueChoresFor({
        chores: [],
        repo: '/r',
        label: 'chore',
        branchPrefix: 'sandwright/',
        tools: { gh, records: async () => [] },
        now,
      }),
    ).toEqual([]);
    expect(gh).not.toHaveBeenCalled();
  });

  it('lists a chore with no run today and no open pull request', async () => {
    const gh = vi.fn<Exec>(async () => '[]');

    expect(
      await dueChoresFor({
        chores,
        repo: '/r',
        label: 'chore',
        branchPrefix: 'sandwright/',
        tools: { gh, records: async () => [] },
        now,
      }),
    ).toEqual(chores);
  });

  it('skips a chore that ran today', async () => {
    const records = async () => [
      runRecord({
        repo: '/r',
        brief: '/r/chores/deps.md',
        queuedAt: new Date('2026-03-11T08:00:00').toISOString(),
      }),
    ];

    expect(
      await dueChoresFor({
        chores,
        repo: '/r',
        label: 'chore',
        branchPrefix: 'sandwright/',
        tools: { gh: async () => '[]', records },
        now,
      }),
    ).toEqual([]);
  });

  it('skips a chore whose pull request is still open', async () => {
    const gh = async () => JSON.stringify([{ headRefName: 'sandwright/deps-20260310-0900' }]);

    expect(
      await dueChoresFor({
        chores,
        repo: '/r',
        label: 'chore',
        branchPrefix: 'sandwright/',
        tools: { gh, records: async () => [] },
        now,
      }),
    ).toEqual([]);
  });
});

describe('nextChoreFor', () => {
  it('is the chore due now, and nothing without chores', async () => {
    const tools = { gh: async () => '[]', records: async () => [] };

    expect(
      await nextChoreFor({
        chores,
        repo: '/r',
        label: 'chore',
        branchPrefix: 'sandwright/',
        tools,
        now,
      }),
    ).toEqual({
      brief: 'chores/deps.md',
      at: new Date('2026-03-11T00:00:00').toISOString(),
    });
    expect(
      await nextChoreFor({
        chores: [],
        repo: '/r',
        label: 'chore',
        branchPrefix: 'sandwright/',
        tools,
        now,
      }),
    ).toBeUndefined();
  });
});
