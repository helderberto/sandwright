import type { StoredReport } from '#/report';
import { render, screen } from '@/test-support/render';

import { ReportView } from './report-view';

const stored = (at: string, overrides: Partial<StoredReport['report']> = {}): StoredReport => ({
  at,
  report: {
    needsYou: [],
    merged: [],
    reverted: [],
    flaky: [],
    costUsd: 3.5,
    firstTry: { merged: 4, firstTry: 3 },
    ...overrides,
  },
});

describe('ReportView', () => {
  describe('Rendering', () => {
    it('shows the latest report in full, with what needs you first', () => {
      render(
        <ReportView
          reports={[
            stored('2026-01-10T08:00:00.000Z', {
              needsYou: ['#7 Search: blocked'],
              merged: [{ title: '#5 Dark mode', url: 'https://github.com/o/r/pull/9' }],
              reverted: [
                {
                  title: '#9 Cache',
                  url: 'https://github.com/o/r/pull/12',
                  reason: 'npm test failed',
                },
              ],
              flaky: ['a.test.ts'],
            }),
          ]}
        />,
      );

      expect(screen.getByRole('heading', { name: 'Needs you' })).toBeInTheDocument();
      expect(screen.getByText('#7 Search: blocked')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '#5 Dark mode' })).toHaveAttribute(
        'href',
        'https://github.com/o/r/pull/9',
      );
      expect(screen.getByText(/#9 Cache: npm test failed/)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Revert pull request' })).toHaveAttribute(
        'href',
        'https://github.com/o/r/pull/12',
      );
      expect(screen.getByText('a.test.ts')).toBeInTheDocument();
      expect(screen.getByText(/75% \(3 of 4\)/)).toBeInTheDocument();
    });

    it('lists the days before, newest first', () => {
      render(
        <ReportView
          reports={[
            stored('2026-01-10T08:00:00.000Z'),
            stored('2026-01-09T08:00:00.000Z', { needsYou: ['#1 Old'] }),
          ]}
        />,
      );

      expect(screen.getByRole('heading', { name: 'Earlier reports' })).toBeInTheDocument();
      expect(screen.getByText('#1 Old')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('says so when no report went out yet', () => {
      render(<ReportView reports={[]} />);

      expect(screen.getByRole('heading', { name: 'No report yet' })).toBeInTheDocument();
    });

    it('shows nothing for an empty section without a heading of its own', () => {
      render(<ReportView reports={[stored('2026-01-10T08:00:00.000Z')]} />);

      expect(screen.queryByRole('heading', { name: 'Reverted' })).not.toBeInTheDocument();
      expect(screen.getByText('Nothing needs you')).toBeInTheDocument();
    });
  });
});
