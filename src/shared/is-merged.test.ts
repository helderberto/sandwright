import { isMerged } from './is-merged.ts';

const batch = { merge: true };
const revert = { url: 'https://github.com/a/b/pull/9', reason: 'red', at: '2026-01-01T00:00:00Z' };

describe('isMerged', () => {
  it('is a done run of a merging batch', () => {
    expect(isMerged({ status: 'done', batch })).toBe(true);
  });

  it('is not a run waiting for review', () => {
    expect(isMerged({ status: 'done', batch: { merge: false } })).toBe(false);
    expect(isMerged({ status: 'done', batch: null })).toBe(false);
  });

  it('is not a run that did not finish', () => {
    expect(isMerged({ status: 'failed', batch })).toBe(false);
  });

  it('is not a merge that was reverted', () => {
    expect(isMerged({ status: 'done', batch, revert })).toBe(false);
  });
});
