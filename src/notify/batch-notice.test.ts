import { NotStartedError } from '#/shared';
import type { RunReport } from '#/summary';
import { batchNotice } from './batch-notice.ts';

const job = { brief: '/w/a.md', branch: 'sandwright/a', issue: null };
const done = { commits: 2, completed: true };
const merged: RunReport = { job, outcome: done, pr: 'https://x/pull/1', merge: 'merged' };
const blocked: RunReport = { job, outcome: { ...done, completed: false, blocked: 'needs a key' } };
const failed: RunReport = { job, outcome: new Error('agent crashed') };

describe('batchNotice', () => {
  it('titles the notice with the project', () => {
    expect(batchNotice({ project: 'shop', reports: [merged] }).title).toBe('sandwright · shop');
  });

  it('counts merged runs', () => {
    expect(batchNotice({ project: 'shop', reports: [merged, merged] }).body).toBe('2 merged');
  });

  it('counts the runs that need a person', () => {
    expect(batchNotice({ project: 'shop', reports: [blocked, failed] }).body).toBe('2 need you');
  });

  it('counts a mixed batch, most wanted first', () => {
    const open: RunReport = { job, outcome: done, pr: 'https://x/pull/2' };
    const unpublished: RunReport = { job, outcome: done, pr: new Error('push refused') };
    const later: RunReport = { job, outcome: new NotStartedError() };

    expect(
      batchNotice({ project: 'shop', reports: [later, merged, open, unpublished, merged] }).body,
    ).toBe('2 merged · 1 open · 1 needs you · 1 not started');
  });

  it('counts a merge that failed as needing a person', () => {
    const refused: RunReport = { ...merged, merge: new Error('checks failed') };

    expect(batchNotice({ project: 'shop', reports: [refused] }).body).toBe('1 needs you');
  });

  it('says when nothing ran', () => {
    expect(batchNotice({ project: 'shop', reports: [] }).body).toBe('no runs');
  });
});
