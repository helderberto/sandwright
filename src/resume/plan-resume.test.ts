import { newBatch, type BatchFile, type BatchTask } from '#/batches';
import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { planResume } from './plan-resume.ts';

const now = new Date('2026-12-05T12:00:00.000Z');

const batchOf = (tasks: readonly BatchTask[], overrides: Partial<BatchFile> = {}): BatchFile => ({
  ...newBatch({
    id: '20261205-0930',
    pid: 4242,
    cwd: '/home/me/app',
    argv: ['run'],
    options: { parallel: 2, merge: true, budgetMs: null, watch: false },
    runIds: [],
    resume: null,
    now: '2026-12-05T09:30:00.000Z',
  }),
  updatedAt: '2026-12-05T10:00:00.000Z',
  tasks,
  ...overrides,
});

const plan = ({
  batch,
  records,
  listed = [],
}: {
  batch: BatchFile;
  records: readonly RunRecord[];
  listed?: readonly string[];
}) => planResume({ batches: [batch], records, listed, now });

const started = runRecord({ id: 'sandwright-a', status: 'interrupted' });
const queued = runRecord({ id: 'sandwright-b', status: 'interrupted', startedAt: null });
const done = runRecord({ id: 'sandwright-c', status: 'done', prUrl: null });

const everyKind = batchOf([
  { runId: 'sandwright-a', status: 'running' },
  { runId: 'sandwright-b', status: 'queued' },
  { runId: 'sandwright-c', status: 'done' },
  { runId: 'sandwright-d', status: 'ended' },
  { runId: 'sandwright-e', status: 'landed' },
]);

describe('planResume', () => {
  it('continues started runs, starts queued ones and publishes done ones, with the gap', () => {
    const [found] = plan({ batch: everyKind, records: [started, queued, done] });

    expect(found).toMatchObject({
      gapMs: 2 * 60 * 60 * 1000,
      continue: [started],
      start: [queued],
      publish: [done],
      watch: false,
      left: [],
    });
  });

  it('restarts a watch', () => {
    const watch = batchOf([], { options: { ...everyKind.options, watch: true } });

    expect(plan({ batch: watch, records: [] })[0]?.watch).toBe(true);
  });

  it.each([
    ['it was stopped', batchOf(everyKind.tasks, { stopped: true })],
    ['it ended', batchOf(everyKind.tasks, { endedAt: '2026-12-05T11:00:00.000Z' })],
    ['it was resumed already', batchOf(everyKind.tasks, { resumedAt: now.toISOString() })],
    ['it is over a week old', batchOf(everyKind.tasks, { updatedAt: '2026-11-20T10:00:00Z' })],
  ])('leaves a batch alone when %s', (_, batch) => {
    expect(plan({ batch, records: [started, queued, done] })).toEqual([]);
  });

  it('leaves runs that were discarded, resolved, stopped or resumed twice, saying why', () => {
    const tasks = everyKind.tasks.slice(0, 3);
    const records = [
      { ...started, resolvedAt: '2026-12-05T10:30:00.000Z' },
      { ...queued, status: 'stopped' as const },
    ];
    const twice = { ...started, resume: { count: 2, gapMs: 1 } };

    expect(plan({ batch: batchOf(tasks), records })[0]?.left).toEqual([
      { runId: 'sandwright-a', reason: 'resolved' },
      { runId: 'sandwright-b', reason: 'stopped' },
      { runId: 'sandwright-c', reason: 'discarded' },
    ]);
    expect(plan({ batch: batchOf(tasks.slice(0, 1)), records: [twice] })[0]?.left).toEqual([
      { runId: 'sandwright-a', reason: 'resumed twice already' },
    ]);
  });

  it('only publishes once the budget ran out', () => {
    const budget = batchOf(everyKind.tasks, {
      options: { ...everyKind.options, budgetMs: 60 * 60 * 1000, watch: true },
    });

    expect(plan({ batch: budget, records: [started, queued, done] })[0]).toMatchObject({
      continue: [],
      start: [],
      publish: [done],
      watch: false,
      left: [
        { runId: 'sandwright-a', reason: 'budget ran out' },
        { runId: 'sandwright-b', reason: 'budget ran out' },
      ],
    });
  });

  it.each([
    ['saved with the run command', ['run', '--issues', '--watch', '--repo', '/home/me/app']],
    ['saved without it', ['--issues', '--watch', '--repo', '/home/me/app']],
  ])('leaves a watch of a listed project to the fresh watch, %s', (_, argv) => {
    const watch = batchOf([], { argv, options: { ...everyKind.options, watch: true } });

    expect(plan({ batch: watch, records: [], listed: ['/home/me/app'] })[0]?.watch).toBe(false);
    expect(plan({ batch: watch, records: [], listed: ['/home/me/other'] })[0]?.watch).toBe(true);
  });

  it('does not restart a watch resumed twice already', () => {
    const watch = batchOf([], {
      options: { ...everyKind.options, watch: true },
      resume: { count: 2, gapMs: 1 },
    });

    expect(plan({ batch: watch, records: [] })[0]?.watch).toBe(false);
  });

  it('never reads a gap below zero, when the clock went back', () => {
    const ahead = batchOf(everyKind.tasks, { updatedAt: '2026-12-05T13:00:00.000Z' });

    expect(plan({ batch: ahead, records: [] })[0]?.gapMs).toBe(0);
  });
});
