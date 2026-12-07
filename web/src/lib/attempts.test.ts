import { makeRun, runById, triaged } from '@/test-support/make-run';

import { taskAttempts } from './attempts';
import type { RunRecord } from './types';

const issue = { number: 7, title: 'Dark mode' };

const runs = triaged([
  makeRun({ id: 'r1', issue, status: 'failed', queuedAt: '2026-01-10T09:00:00.000Z' }),
  makeRun({ id: 'r9', issue: { number: 8, title: 'Other' } }),
  makeRun({ id: 'r3', issue, status: 'done', queuedAt: '2026-01-10T11:00:00.000Z' }),
  makeRun({ id: 'r2', issue, status: 'stopped', queuedAt: '2026-01-10T10:00:00.000Z' }),
]);
const run = (id: string) => runById({ runs, id });

const ids = (attempts: readonly RunRecord[]) => attempts.map(({ id }) => id);

describe('taskAttempts', () => {
  it('lists every run of the task, newest first, with the run itself', () => {
    expect(ids(taskAttempts({ run: run('r2'), runs }))).toEqual(['r3', 'r2', 'r1']);
  });

  it('finds the later runs from the earliest one', () => {
    expect(ids(taskAttempts({ run: run('r1'), runs }))).toEqual(['r3', 'r2', 'r1']);
  });

  it('holds only the run when it is alone in its task', () => {
    expect(ids(taskAttempts({ run: run('r9'), runs }))).toEqual(['r9']);
  });

  it('keeps the run when the list misses it', () => {
    const others = runs.filter(({ id }) => id !== 'r2');

    expect(ids(taskAttempts({ run: run('r2'), runs: others }))).toEqual(['r3', 'r2', 'r1']);
  });
});
