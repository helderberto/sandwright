import type { RunReport } from '#/summary';
import { reportReason } from './report-reason.ts';

const report = (change: Partial<RunReport>) =>
  ({
    outcome: { commits: 1, completed: true },
    pr: 'url',
    merge: 'merged',
    ...change,
  }) as RunReport;

describe('reportReason', () => {
  it('gives the error that ended the run', () => {
    expect(reportReason(report({ outcome: new Error('Budget exceeded') }))).toBe('Budget exceeded');
  });

  it('names the check that still failed', () => {
    const outcome = { commits: 1, completed: false, failedCheck: 'npm test' };

    expect(reportReason(report({ outcome }))).toBe('checks still failing: npm test');
  });

  it('gives a failed merge', () => {
    expect(reportReason(report({ merge: new Error('Not merged: conflicts') }))).toBe(
      'Not merged: conflicts',
    );
  });

  it('says so when the run ended short', () => {
    expect(reportReason(report({ outcome: { commits: 0, completed: false } }))).toBe(
      'ended without completing',
    );
  });
});
