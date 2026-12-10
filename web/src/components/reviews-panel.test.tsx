import type { RunReview } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

import { ReviewsPanel } from './reviews-panel';

const NOW = Date.parse('2026-01-10T11:00:00.000Z');

const changes: RunReview = {
  round: 1,
  at: '2026-01-10T10:30:00.000Z',
  verdict: 'changes',
  findings: [
    { file: 'src/a.ts', line: 3, problem: 'Off by one' },
    { file: 'src/b.ts', line: null, problem: 'No tests' },
  ],
};

const RUNS = [
  makeRun({
    id: 'r1',
    name: 'theme.md',
    status: 'running',
    phase: 'reviewing',
    phaseSince: '2026-01-10T10:58:00.000Z',
    reviewAgent: 'codex',
    reviewModel: 'claude-sonnet-5-5',
  }),
  makeRun({
    id: 'r2',
    issue: { number: 41, title: 'Fix login' },
    status: 'incomplete',
    error: 'Review not passed',
    reviews: [changes, { ...changes, round: 2, at: '2026-01-10T10:50:00.000Z' }],
    reviewModel: 'claude-opus-5-5',
  }),
  makeRun({ id: 'r3', name: 'never-reviewed.md' }),
];

const rows = () => screen.getAllByRole('row').slice(1);

const row = (name: RegExp) => within(screen.getByRole('row', { name }));

describe('ReviewsPanel', () => {
  describe('Rendering', () => {
    it('shows one row per review: run, issue, round, verdict, model, findings and when', () => {
      render(<ReviewsPanel runs={RUNS} now={NOW} onOpen={vi.fn()} />);

      expect(rows()).toHaveLength(2);
      expect(row(/theme\.md/).getByText('theme.md')).toBeInTheDocument();
      expect(row(/theme\.md/).getByText('1/2')).toBeInTheDocument();
      expect(row(/theme\.md/).getByText('Reviewing')).toBeInTheDocument();
      expect(row(/theme\.md/).getByText('claude-sonnet-5-5')).toBeInTheDocument();
      expect(row(/theme\.md/).getByText('codex')).toBeInTheDocument();
      expect(row(/theme\.md/).getByText('2m ago')).toBeInTheDocument();
      expect(row(/Fix login/).getByText('#41')).toBeInTheDocument();
      expect(row(/Fix login/).getByText('2/2')).toBeInTheDocument();
      expect(row(/Fix login/).getByText('Not passed')).toBeInTheDocument();
      expect(row(/Fix login/).getByText('2')).toBeInTheDocument();
    });

    it('says no run has been reviewed yet, and why', () => {
      render(<ReviewsPanel runs={[makeRun()]} now={NOW} onOpen={vi.fn()} />);

      expect(screen.getByRole('heading', { name: 'No reviews yet' })).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('keeps the verdict picked', async () => {
      const { user } = render(<ReviewsPanel runs={RUNS} now={NOW} onOpen={vi.fn()} />);

      await user.selectOptions(screen.getByRole('combobox', { name: 'Verdict' }), 'Not passed');

      expect(rows()).toHaveLength(1);
      expect(row(/Fix login/).getByText('Not passed')).toBeInTheDocument();
    });

    it('opens the run of a review', async () => {
      const onOpen = vi.fn();
      const { user } = render(<ReviewsPanel runs={RUNS} now={NOW} onOpen={onOpen} />);

      await user.click(screen.getByRole('button', { name: '#41 Fix login' }));

      expect(onOpen).toHaveBeenCalledWith('r2');
    });
  });
});
