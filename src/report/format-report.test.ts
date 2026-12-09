import { formatReport } from './format-report.ts';

describe('formatReport', () => {
  it('shows what needs you first, then merges, flaky tests, cost and the first-try rate', () => {
    const text = formatReport({
      needsYou: ['#7 Search: blocked'],
      merged: [{ title: '#5 Dark mode', url: 'https://github.com/o/r/pull/9' }],
      reverted: [
        { title: '#9 Cache', url: 'https://github.com/o/r/pull/12', reason: 'npm test failed' },
      ],
      flaky: ['a.test.ts'],
      costUsd: 3.5,
      firstTry: { merged: 4, firstTry: 3 },
    });

    expect(text.split('\n')).toEqual([
      'Needs you (1)',
      '- #7 Search: blocked',
      'Merged (1)',
      '- #5 Dark mode https://github.com/o/r/pull/9',
      'Reverted (1)',
      '- #9 Cache: npm test failed https://github.com/o/r/pull/12',
      'Flaky tests (1)',
      '- a.test.ts',
      'Cost: $3.50 (estimated, at list price)',
      'First try: 75% (3 of 4)',
    ]);
  });

  it('says so when a section is empty', () => {
    const text = formatReport({
      needsYou: [],
      merged: [],
      reverted: [],
      flaky: [],
      costUsd: null,
      firstTry: { merged: 0, firstTry: 0 },
    });

    expect(text.split('\n')).toEqual([
      'Needs you: nothing',
      'Merged: nothing',
      'Flaky tests: none',
      'Cost: unknown',
      'First try: no merges',
    ]);
  });
});
