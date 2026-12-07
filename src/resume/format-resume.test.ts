import { newBatch } from '#/batches';
import { runRecord } from '#/test-support';
import { formatGap, formatResume } from './format-resume.ts';
import type { ResumePlan } from './types.ts';

const batch = newBatch({
  id: '20261205-0930',
  pid: 4242,
  cwd: '/home/me/app',
  argv: ['run', '--issues', '--watch'],
  options: { parallel: 2, merge: true, budgetMs: null, watch: true },
  runIds: [],
  resume: null,
  now: '2026-12-05T09:30:00.000Z',
});

const empty: ResumePlan = {
  batch,
  gapMs: 0,
  continue: [],
  start: [],
  publish: [],
  watch: false,
  left: [],
};

describe('formatGap', () => {
  it.each([
    [45_000, '45s'],
    [5 * 60_000, '5m 0s'],
    [2 * 60 * 60_000 + 5 * 60_000, '2h 5m'],
    [26 * 60 * 60_000, '1d 2h'],
  ])('reads %i ms as %s', (ms, text) => {
    expect(formatGap(ms)).toBe(text);
  });
});

describe('formatResume', () => {
  it('lists what each batch gets, and what is left for you', () => {
    const plan: ResumePlan = {
      ...empty,
      gapMs: 2 * 60 * 60_000,
      continue: [runRecord({ id: 'sandwright-a' })],
      start: [runRecord({ id: 'sandwright-b' })],
      publish: [runRecord({ id: 'sandwright-c' })],
      watch: true,
      left: [{ runId: 'sandwright-d', reason: 'resolved' }],
    };

    expect(formatResume([plan])).toEqual([
      'batch 20261205-0930  stopped 2h 0m ago without finishing',
      '  continue  sandwright-a',
      '  start     sandwright-b',
      '  publish   sandwright-c',
      '  watch     sandwright run --issues --watch',
      '  leave     sandwright-d: resolved',
    ]);
  });

  it('says when there is nothing to resume', () => {
    expect(formatResume([empty])).toEqual(['Nothing to resume.']);
  });
});
