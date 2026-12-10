import { fakeExec } from '#/test-support';
import { batchRecords, readBase } from './batch-records.ts';

const job = (name: string) => ({
  name,
  repo: '/home/me/app',
  branch: `sandwright/${name}-20261205-0930`,
  brief: `/home/me/app/.sandwright/briefs/${name}.md`,
  agent: 'claude-code' as const,
  model: 'claude-opus-5-5',
  sandbox: 'sandwright' as const,
  maxIterations: 10,
  issue: null,
  pull: null,
  logPath: `/logs/${name}.log`,
  review: false,
  reviewModel: 'claude-opus-5-5',
});

const run = {
  batchId: '20261205-0930',
  pid: 4242,
  now: '2026-12-05T09:30:00.000Z',
  base: { branch: 'main', sha: 'abc123' },
  merge: true,
  budget: { ms: 60 * 60 * 1000, source: 'project' as const },
  watch: false,
  lineage: null,
  resume: null,
};

describe('batchRecords', () => {
  it('gives each run its place in the batch, the merge choice and when the budget ends, how long it is and where it was set', () => {
    const items = batchRecords({ jobs: [job('a'), job('b')], run });

    expect(items.map(({ record }) => record.batch)).toEqual([
      {
        position: 1,
        size: 2,
        merge: true,
        budgetEndsAt: '2026-12-05T10:30:00.000Z',
        budget: run.budget,
      },
      {
        position: 2,
        size: 2,
        merge: true,
        budgetEndsAt: '2026-12-05T10:30:00.000Z',
        budget: run.budget,
      },
    ]);
    expect(items[1]).toMatchObject({
      job: job('b'),
      record: { id: 'sandwright-b-20261205-0930', base: run.base, lineage: null },
    });
  });

  it('has no budget end without a budget, and keeps the lineage', () => {
    const lineage = { kind: 'retry', runId: 'sandwright-a-20261204-0930' } as const;

    const [item] = batchRecords({ jobs: [job('a')], run: { ...run, budget: null, lineage } });

    expect(item?.record).toMatchObject({ batch: { budgetEndsAt: null, budget: null }, lineage });
  });

  it('records the origin of each run', () => {
    const lineage = { kind: 'continue', runId: 'sandwright-a-20261204-0930' } as const;
    const issue = { number: 7, title: 'Fix login' };
    const pull = { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'sandwright/a' };

    const origins = [
      batchRecords({ jobs: [job('a')], run }),
      batchRecords({ jobs: [{ ...job('a'), issue }], run }),
      batchRecords({ jobs: [{ ...job('a'), issue, pull }], run }),
      batchRecords({ jobs: [{ ...job('a'), issue }], run: { ...run, watch: true } }),
      batchRecords({ jobs: [job('a')], run: { ...run, lineage } }),
      batchRecords({ jobs: [job('a')], run: { ...run, resume: { count: 1, gapMs: 0 } } }),
    ].map(([item]) => item?.record.origin);

    expect(origins).toEqual(['brief', 'issue', 'pr', 'watch', 'continue', 'resume']);
  });
});

describe('readBase', () => {
  it('reads the checked-out branch and its commit', async () => {
    const git = fakeExec({
      'rev-parse --abbrev-ref HEAD': 'main\n',
      'rev-parse HEAD': 'abc123\n',
    });

    expect(await readBase(git)).toEqual({ branch: 'main', sha: 'abc123' });
  });

  it('is null when git fails, as in a repo with no commits', async () => {
    expect(await readBase(fakeExec({}))).toBeNull();
  });
});
