import { makeRun } from '@/test-support/make-run';

import { pausedText, planLimitNotice, planStatus } from './plan-limit';

const paused = (resumesAt: string | null) =>
  makeRun({ status: 'paused', finishedAt: null, resumesAt });

describe('pausedText', () => {
  it('says when a paused run resumes', () => {
    expect(pausedText(paused('2026-12-07T18:00:00.000Z'), 'UTC')).toBe(
      'Plan limit reached, resumes at 18:00',
    );
  });

  it('says it tries again without a reset time', () => {
    expect(pausedText(paused(null), 'UTC')).toBe(
      'Plan limit reached, tries again every 15 minutes',
    );
  });
});

describe('planLimitNotice', () => {
  it('counts the paused runs and gives the earliest resume time', () => {
    const runs = [
      paused('2026-12-07T19:00:00.000Z'),
      paused('2026-12-07T18:00:00.000Z'),
      makeRun({ status: 'running' }),
    ];

    expect(planLimitNotice(runs, 'UTC')).toBe(
      'Claude plan limit reached. 2 runs paused, resuming at 18:00',
    );
  });

  it('says one run, and that it tries again without a reset time', () => {
    expect(planLimitNotice([paused(null)], 'UTC')).toBe(
      'Claude plan limit reached. 1 run paused, trying again every 15 minutes',
    );
  });

  it('says nothing when no run is paused', () => {
    expect(planLimitNotice([makeRun({ status: 'failed' })], 'UTC')).toBeNull();
  });
});

describe('planStatus', () => {
  it('gives the earliest resume time while runs are paused', () => {
    const runs = [paused('2026-12-07T19:00:00.000Z'), paused('2026-12-07T18:00:00.000Z')];
    expect(planStatus(runs, 'UTC')).toBe('Plan limit · resumes 18:00');
  });

  it('says it retries without a resume time', () => {
    expect(planStatus([paused(null)], 'UTC')).toBe('Plan limit · retrying every 15 minutes');
  });

  it('gives nothing with no run paused', () => {
    expect(planStatus([makeRun({ status: 'running' })], 'UTC')).toBeNull();
  });
});
