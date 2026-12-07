import type { RunReview } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { RunReviews } from './run-reviews';

const reviews: readonly RunReview[] = [
  {
    round: 1,
    at: '2026-01-10T10:10:00.000Z',
    verdict: 'changes',
    findings: [
      { file: 'src/theme.ts', line: 12, problem: 'Dark mode ignores the system setting' },
      { file: '', line: null, problem: '<b>No tests</b> for the toggle' },
    ],
  },
  { round: 2, at: '2026-01-10T10:20:00.000Z', verdict: 'approve', findings: [] },
];

describe('RunReviews', () => {
  it('lists each round with its verdict', () => {
    render(<RunReviews run={makeRun({ reviews })} />);

    expect(screen.getByText('Round 1')).toBeDefined();
    expect(screen.getByText('Changes asked')).toBeDefined();
    expect(screen.getByText('Round 2')).toBeDefined();
    expect(screen.getByText('Approved')).toBeDefined();
  });

  it('shows each finding with its place, as untrusted agent text', () => {
    render(<RunReviews run={makeRun({ reviews })} />);

    expect(screen.getByText('src/theme.ts:12')).toBeDefined();
    expect(screen.getByText('Dark mode ignores the system setting')).toBeDefined();
    expect(screen.getByText('<b>No tests</b> for the toggle')).toBeDefined();
    expect(screen.getByText(/written by the reviewer agent/i)).toBeDefined();
  });

  it('renders nothing for a run nobody reviewed', () => {
    const { container } = render(<RunReviews run={makeRun()} />);

    expect(container.textContent).toBe('');
  });
});
