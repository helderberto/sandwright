import { queuedRecord } from '#/run-state';
import type { Job } from '#/shared';
import { mainCheckFor } from './main-check-for.ts';

const job = {
  name: 'sort',
  branch: 'sandwright/sort-1',
  issue: { number: 7, title: 'Sort' },
} as Job;

const record = queuedRecord({
  job,
  run: {
    batchId: 'b',
    pid: 1,
    now: '2026-12-05T09:30:00.000Z',
    base: null,
    batch: null,
    lineage: null,
    resume: null,
    origin: 'issue',
  },
});

describe('mainCheckFor', () => {
  it("saves the run's pull request before checking main, so a revert can find it", async () => {
    const calls: string[] = [];
    const save = vi.fn(async () => {
      calls.push('save');
    });
    const mainGreen = vi.fn(async () => {
      calls.push('check');
      return { passed: true };
    });

    const result = await mainCheckFor({
      records: [{ job, record }],
      save,
      mainGreen,
    })({ job, pr: 'https://github.com/o/r/pull/3', wasGreen: true });

    expect(calls).toEqual(['save', 'check']);
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ id: record.id, prUrl: 'https://github.com/o/r/pull/3' }),
    );
    expect(mainGreen).toHaveBeenCalledWith({ runId: record.id, job, wasGreen: true });
    expect(result).toEqual({ passed: true });
  });
});
