import type { RunReview } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

import { RunReviews } from './run-reviews';

const PR = 'https://github.com/me/app/pull/7';
// The sha256 of src/a.ts, which GitHub anchors the file's diff with.
const A_DIFF = `${PR}/files#diff-072fc23b941d05af2383888f292b78e406e0e82a4a3f8ee698113dd9bcc79e5f`;

const reviews: readonly RunReview[] = [
  {
    round: 1,
    at: '2026-01-10T10:10:00.000Z',
    verdict: 'changes',
    findings: [
      { file: 'src/a.ts', line: 12, problem: 'Dark mode ignores the system setting' },
      { file: 'src/b.ts', line: null, problem: 'No tests for the toggle' },
      { file: 'src/a.ts', line: 30, problem: 'The toggle forgets its state' },
      { file: '', line: null, problem: '<img src=x onerror=alert(1)> <b>Bold</b> claim' },
    ],
  },
  { round: 2, at: '2026-01-10T10:20:00.000Z', verdict: 'approve', findings: [] },
];

const round = (name: string) => within(screen.getByRole('listitem', { name }));

describe('RunReviews', () => {
  describe('Rendering', () => {
    it("lists every round's verdict, in order", () => {
      render(<RunReviews run={makeRun({ reviews })} />);

      const rounds = screen.getAllByRole('listitem', { name: /^Round/ });
      expect(rounds.map((item) => item.getAttribute('aria-label'))).toEqual(['Round 1', 'Round 2']);
      expect(round('Round 1').getByText('Changes requested')).toBeInTheDocument();
      expect(round('Round 2').getByText('Approved')).toBeInTheDocument();
    });

    it('groups the findings of a round by file', () => {
      render(<RunReviews run={makeRun({ reviews })} />);

      const a = within(screen.getByRole('list', { name: 'src/a.ts' }));
      expect(a.getAllByRole('listitem')).toHaveLength(2);
      expect(a.getByText('Dark mode ignores the system setting')).toBeInTheDocument();
      expect(a.getByText('The toggle forgets its state')).toBeInTheDocument();
      const b = within(screen.getByRole('list', { name: 'src/b.ts' }));
      expect(b.getByText('No tests for the toggle')).toBeInTheDocument();
    });

    it('renders a finding that holds HTML as text, never as HTML', () => {
      render(<RunReviews run={makeRun({ reviews })} />);

      expect(
        screen.getByText('<img src=x onerror=alert(1)> <b>Bold</b> claim'),
      ).toBeInTheDocument();
      expect(screen.queryByRole('img')).toBeNull();
      expect(screen.queryByText('Bold')).toBeNull();
      expect(screen.getByText(/written by the reviewer agent/i)).toBeInTheDocument();
    });

    it("links each finding to its line in the pull request's diff", async () => {
      render(<RunReviews run={makeRun({ reviews, prUrl: PR })} />);

      expect(await screen.findByRole('link', { name: 'Line 12' })).toHaveAttribute(
        'href',
        `${A_DIFF}R12`,
      );
      expect(await screen.findByRole('link', { name: 'Line 30' })).toHaveAttribute(
        'href',
        `${A_DIFF}R30`,
      );
    });

    it('shows the line as text while the run has no pull request', () => {
      render(<RunReviews run={makeRun({ reviews })} />);

      expect(screen.getByText('Line 12')).toBeInTheDocument();
      expect(screen.queryByRole('link')).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('renders nothing for a run nobody reviewed', () => {
      render(<RunReviews run={makeRun()} />);

      expect(screen.queryByRole('region', { name: 'Review' })).toBeNull();
    });
  });
});
