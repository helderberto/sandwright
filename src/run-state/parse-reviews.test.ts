import { parseReviews } from './parse-reviews.ts';

const round = {
  round: 1,
  at: '2026-12-05T09:50:00.000Z',
  verdict: 'changes',
  findings: [
    { file: 'src/a.ts', line: 3, problem: 'Off by one' },
    { file: '', line: null, problem: 'No tests' },
  ],
};

describe('parseReviews', () => {
  it('keeps each well-formed round', () => {
    expect(parseReviews([round, { ...round, round: 2, verdict: 'approve', findings: [] }])).toEqual(
      [round, { ...round, round: 2, verdict: 'approve', findings: [] }],
    );
  });

  it('reads a record from before reviews as having none', () => {
    expect(parseReviews(undefined)).toEqual([]);
  });

  it.each([
    ['an unknown verdict', { ...round, verdict: 'lgtm' }],
    ['a finding without a problem', { ...round, findings: [{ file: 'a.ts', line: 1 }] }],
    ['a round without a number', { ...round, round: '1' }],
  ])('drops them all for %s', (_, bad) => {
    expect(parseReviews([round, bad])).toEqual([]);
  });
});
