import type { StalePull } from '#/catch-up';
import type { Job } from '#/shared';
import { planBatch, type BatchCli, type BatchDeps } from './plan-batch.ts';

const job = ({ branch, pull }: { branch: string; pull: number | null }) =>
  ({
    branch,
    issue: { number: Number(/\/(\d+)-/.exec(branch)?.[1] ?? 0), title: '' },
    pull: pull === null ? null : { number: pull, url: '', branch },
  }) as Job;

const stale = (pull: number): StalePull => ({
  pull,
  base: 'main',
  reason: 'conflicts in a.ts',
  issues: [pull + 10],
});

const cli = (overrides: Partial<BatchCli> = {}): BatchCli => ({
  issues: [],
  pulls: null,
  adoptAny: false,
  fresh: false,
  branch: null,
  watch: false,
  ...overrides,
});

const deps = (
  found: readonly StalePull[] | Error,
): BatchDeps & {
  planJobs: ReturnType<typeof vi.fn<BatchDeps['planJobs']>>;
  findStale: ReturnType<typeof vi.fn<BatchDeps['findStale']>>;
  checkReplies: ReturnType<typeof vi.fn<BatchDeps['checkReplies']>>;
} => ({
  planJobs: vi.fn<BatchDeps['planJobs']>(async ({ pulls }) =>
    pulls === null
      ? [job({ branch: 'sandwright/7-a', pull: null }), job({ branch: 'sandwright/8-b', pull: 30 })]
      : pulls.map((pull) => job({ branch: `sandwright/pr-${pull}`, pull })),
  ),
  findStale: vi.fn<BatchDeps['findStale']>(async () => {
    if (found instanceof Error) {
      throw found;
    }
    return found;
  }),
  checkReplies: vi.fn<BatchDeps['checkReplies']>(async () => []),
  warn: vi.fn(),
});

describe('planBatch', () => {
  it('checks open pull requests once at the start of an issue batch, and catches up the stale', async () => {
    const fake = deps([stale(21)]);

    const { jobs, stale: found } = await planBatch({ cli: cli(), deps: fake });

    expect(fake.findStale).toHaveBeenCalledTimes(1);
    expect(jobs.map(({ branch }) => branch)).toEqual([
      'sandwright/7-a',
      'sandwright/8-b',
      'sandwright/pr-21',
    ]);
    expect(fake.planJobs).toHaveBeenLastCalledWith(
      expect.objectContaining({ issues: null, pulls: [21] }),
    );
    expect(found).toEqual([stale(21)]);
  });

  it('continues the blocked runs a writer answered, and plans no fresh run beside them', async () => {
    const fake = deps([]);
    fake.checkReplies.mockResolvedValue([7]);

    const { jobs } = await planBatch({ cli: cli(), deps: fake });

    expect(fake.checkReplies).toHaveBeenCalledTimes(1);
    expect(jobs.map(({ branch }) => branch)).toEqual(['sandwright/8-b']);
  });

  it('adds no catch-up for a pull request the batch already works on', async () => {
    const fake = deps([stale(30)]);

    const { jobs, stale: found } = await planBatch({ cli: cli(), deps: fake });

    expect(jobs).toHaveLength(2);
    expect(found).toEqual([]);
  });

  it('adds none when each pull request merges cleanly and passes', async () => {
    const fake = deps([]);

    const { jobs } = await planBatch({ cli: cli(), deps: fake });

    expect(jobs).toHaveLength(2);
    expect(fake.planJobs).toHaveBeenCalledTimes(1);
  });

  it('warns and goes on when the check fails', async () => {
    const fake = deps(new Error('gh: network down'));

    const { jobs } = await planBatch({ cli: cli(), deps: fake });

    expect(jobs).toHaveLength(2);
    expect(fake.warn).toHaveBeenCalledWith(expect.stringContaining('gh: network down'));
  });

  it.each([
    ['a watch, which checks on each poll', cli({ watch: true })],
    ['--pr', cli({ issues: null, pulls: [5] })],
    ['briefs', cli({ issues: null })],
    ['continue on a branch', cli({ branch: 'sandwright/7-a' })],
  ])('leaves the check out of %s', async (_, args) => {
    const fake = deps([stale(21)]);

    await planBatch({ cli: args, deps: fake });

    expect(fake.findStale).not.toHaveBeenCalled();
    expect(fake.checkReplies).not.toHaveBeenCalled();
  });

  it('plans nothing up front for a watch', async () => {
    const fake = deps([]);

    await expect(planBatch({ cli: cli({ watch: true }), deps: fake })).resolves.toEqual({
      jobs: [],
      stale: [],
    });
  });
});
