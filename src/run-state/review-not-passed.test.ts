import { runRecord } from '#/test-support';
import { isReviewNotPassed, notPassedFindings } from './review-not-passed.ts';

const finding = { file: 'src/a.ts', line: 12, problem: 'Off by one in the loop' };
const notPassed = runRecord({
  status: 'incomplete',
  error: 'Review not passed',
  reviews: [
    { round: 1, at: '2026-12-05T09:40:00.000Z', verdict: 'changes', findings: [] },
    { round: 2, at: '2026-12-05T09:50:00.000Z', verdict: 'changes', findings: [finding] },
  ],
});

describe('isReviewNotPassed', () => {
  it('is true for a run the reviewer never approved', () => {
    expect(isReviewNotPassed(notPassed)).toBe(true);
  });

  it('is false for a run that ended short for another reason', () => {
    expect(isReviewNotPassed(runRecord({ status: 'incomplete', error: null }))).toBe(false);
  });

  it('is false once the run has a pull request', () => {
    expect(isReviewNotPassed({ ...notPassed, prUrl: 'https://github.com/o/r/pull/7' })).toBe(false);
  });
});

describe('notPassedFindings', () => {
  it("is the last round's findings of a run that didn't pass its review", () => {
    expect(notPassedFindings(notPassed)).toEqual([finding]);
  });

  it('is empty for any other run', () => {
    expect(notPassedFindings(runRecord())).toEqual([]);
    expect(notPassedFindings(null)).toEqual([]);
  });
});
