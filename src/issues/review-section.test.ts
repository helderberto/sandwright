import type { Review } from '#/shared';
import { reviewSection } from './review-section.ts';

const CHANGES: Review = {
  verdict: 'changes',
  findings: [
    { file: 'src/a.ts', line: 12, problem: 'Off by one' },
    { file: '', line: null, problem: 'No tests' },
  ],
};
const APPROVE: Review = { verdict: 'approve', findings: [] };

describe('reviewSection', () => {
  it('lists each round with its verdict and findings', () => {
    expect(reviewSection({ reviews: [CHANGES, APPROVE], secrets: [] })).toBe(
      [
        '## Review',
        '',
        'Round 1: changes',
        '',
        '```text',
        'src/a.ts:12: Off by one',
        'No tests',
        '```',
        '',
        'Round 2: approve',
        '',
      ].join('\n'),
    );
  });

  it('is empty for a run nobody reviewed', () => {
    expect(reviewSection({ reviews: [], secrets: [] })).toBe('');
  });

  it("masks secrets in the findings, and keeps them from closing the reviewer's block", () => {
    const token = ['sk', 'ant', 'abcdefghij'].join('-');
    const section = reviewSection({
      reviews: [
        {
          verdict: 'changes',
          findings: [
            {
              file: 'a.ts',
              line: 1,
              problem: `Leaks ${token} and my-secret-value ${'`'.repeat(3)}`,
            },
          ],
        },
      ],
      secrets: ['my-secret-value'],
    });

    expect(section).toContain('a.ts:1: Leaks *** and *** ʼʼʼ');
    expect(section).not.toContain(token);
  });
});
