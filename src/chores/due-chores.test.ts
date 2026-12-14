import type { RunRecord } from '#/shared';
import { choreOpen, dueChores, nextChore } from './due-chores.ts';

const REPO = '/work/app';
const now = new Date('2026-03-11T15:20:00');
const chores = [
  { every: 'daily', brief: '.sandwright/chores/deps.md' },
  { every: 'weekly', brief: '.sandwright/chores/lint-sweep.md' },
];

const ranAt = ({ brief, queuedAt }: { brief: string; queuedAt: string }) =>
  ({
    repo: REPO,
    brief: `${REPO}/${brief}`,
    queuedAt: new Date(queuedAt).toISOString(),
  }) as RunRecord;

describe('dueChores', () => {
  it('lists every chore with no run in its current period', () => {
    expect(
      dueChores({ chores, repo: REPO, records: [], branchPrefix: 'sandwright/', open: [], now }),
    ).toEqual(chores);
  });

  it('skips a chore that started in the current period', () => {
    const records = [ranAt({ brief: chores[0]?.brief ?? '', queuedAt: '2026-03-11T00:05:00' })];

    expect(
      dueChores({ chores, repo: REPO, records, branchPrefix: 'sandwright/', open: [], now }),
    ).toEqual([chores[1]]);
  });

  it('runs a chore again once a new period began', () => {
    const records = [ranAt({ brief: chores[0]?.brief ?? '', queuedAt: '2026-03-10T09:00:00' })];

    expect(
      dueChores({ chores, repo: REPO, records, branchPrefix: 'sandwright/', open: [], now }),
    ).toContainEqual(chores[0]);
  });

  it('ignores runs of the same brief in another repo', () => {
    const records = [
      { ...ranAt({ brief: chores[0]?.brief ?? '', queuedAt: '2026-03-11T00:05:00' }), repo: '/x' },
    ];

    expect(
      dueChores({ chores, repo: REPO, records, branchPrefix: 'sandwright/', open: [], now }),
    ).toContainEqual(chores[0]);
  });

  it('skips a chore while its pull request is open', () => {
    expect(
      dueChores({
        chores,
        repo: REPO,
        records: [],
        branchPrefix: 'sandwright/',
        open: ['sandwright/deps-20260310-0900'],
        now,
      }),
    ).toEqual([chores[1]]);
  });
});

describe('choreOpen', () => {
  const prefix = 'sandwright/';

  it('matches the chore by its branch name, not a longer one', () => {
    expect(
      choreOpen({ brief: 'chores/lint.md', prefix, open: ['sandwright/lint-fix-20260310-0900'] }),
    ).toBe(false);
    expect(
      choreOpen({ brief: 'chores/lint.md', prefix, open: ['sandwright/lint-20260310-0900-retry'] }),
    ).toBe(true);
  });

  it('does not match a chore whose name ends in this chore name', () => {
    expect(
      choreOpen({ brief: 'chores/lint.md', prefix, open: ['sandwright/deps-lint-20260310-0900'] }),
    ).toBe(false);
  });

  it('does not match a branch of another prefix', () => {
    expect(choreOpen({ brief: 'chores/lint.md', prefix, open: ['other/lint-20260310-0900'] })).toBe(
      false,
    );
  });
});

describe('dueChores, failed attempts', () => {
  it('skips a chore attempted in the current period, though no run was recorded', () => {
    const attempts = [{ brief: chores[0]?.brief ?? '', at: new Date('2026-03-11T09:00:00') }];

    expect(
      dueChores({
        chores,
        repo: REPO,
        records: [],
        branchPrefix: 'sandwright/',
        open: [],
        attempts,
        now,
      }),
    ).toEqual([chores[1]]);
  });

  it('runs it again once a new period began', () => {
    const attempts = [{ brief: chores[0]?.brief ?? '', at: new Date('2026-03-10T09:00:00') }];

    expect(
      dueChores({
        chores,
        repo: REPO,
        records: [],
        branchPrefix: 'sandwright/',
        open: [],
        attempts,
        now,
      }),
    ).toContainEqual(chores[0]);
  });
});

describe('nextChore', () => {
  it('is the longest-due chore when some have not run this period', () => {
    expect(
      nextChore({ chores, repo: REPO, records: [], branchPrefix: 'sandwright/', open: [], now }),
    ).toEqual({
      brief: chores[1]?.brief,
      at: new Date('2026-03-09T00:00:00').toISOString(),
    });
  });

  it('is the earliest coming occurrence once all ran', () => {
    const records = chores.map(({ brief }) => ranAt({ brief, queuedAt: '2026-03-11T08:00:00' }));

    expect(
      nextChore({ chores, repo: REPO, records, branchPrefix: 'sandwright/', open: [], now }),
    ).toEqual({
      brief: chores[0]?.brief,
      at: new Date('2026-03-12T00:00:00').toISOString(),
    });
  });

  it('is undefined without chores', () => {
    expect(
      nextChore({
        chores: [],
        repo: REPO,
        records: [],
        branchPrefix: 'sandwright/',
        open: [],
        now,
      }),
    ).toBeUndefined();
  });
});
