import { runRecord } from '#/test-support';
import { newBatch, taskStatus, withLanded, withRecord } from './batch-file.ts';

const batch = newBatch({
  id: '20261205-0930',
  pid: 4242,
  cwd: '/home/me/app',
  argv: ['run', '--issues'],
  options: { parallel: 2, merge: true, budgetMs: null, watch: false },
  runIds: ['sandwright-a', 'sandwright-b'],
  resume: null,
  now: '2026-12-05T09:30:00.000Z',
});

describe('newBatch', () => {
  it('queues every run, unstopped and unfinished', () => {
    expect(batch).toMatchObject({
      tasks: [
        { runId: 'sandwright-a', status: 'queued' },
        { runId: 'sandwright-b', status: 'queued' },
      ],
      stopped: false,
      endedAt: null,
      resumedAt: null,
      nextCheckAt: null,
      updatedAt: '2026-12-05T09:30:00.000Z',
    });
  });
});

describe('taskStatus', () => {
  it.each([
    ['queued', null, 'queued'],
    ['running', null, 'running'],
    ['done', null, 'done'],
    ['done', 'https://github.com/me/app/pull/9', 'landed'],
    ['failed', null, 'ended'],
    ['incomplete', null, 'ended'],
    ['stopped', null, 'ended'],
  ] as const)('reads a %s record with pr %s as %s', (status, prUrl, expected) => {
    expect(taskStatus(runRecord({ status, prUrl }))).toBe(expected);
  });
});

describe('withRecord', () => {
  it("changes the run's task to its record's state", () => {
    const record = runRecord({ id: 'sandwright-b', status: 'running' });

    expect(withRecord({ batch, record }).tasks).toEqual([
      { runId: 'sandwright-a', status: 'queued' },
      { runId: 'sandwright-b', status: 'running' },
    ]);
  });

  it('adds a run the batch found later, as a watch does', () => {
    const record = runRecord({ id: 'sandwright-c', status: 'queued' });

    expect(withRecord({ batch, record }).tasks).toHaveLength(3);
  });

  it('never moves a landed run back to done', () => {
    const record = runRecord({ id: 'sandwright-a', status: 'done' });
    const landed = withLanded({ batch: withRecord({ batch, record }), runIds: ['sandwright-a'] });

    expect(withRecord({ batch: landed, record }).tasks[0]?.status).toBe('landed');
  });
});

describe('withLanded', () => {
  it('lands done runs, leaving the others', () => {
    const done = withRecord({ batch, record: runRecord({ id: 'sandwright-a', status: 'done' }) });

    expect(withLanded({ batch: done, runIds: ['sandwright-a', 'sandwright-b'] }).tasks).toEqual([
      { runId: 'sandwright-a', status: 'landed' },
      { runId: 'sandwright-b', status: 'queued' },
    ]);
  });
});
