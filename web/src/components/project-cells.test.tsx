// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { render, screen } from '@/test-support/testing-library';
import type { ProjectRow } from '@/lib/project-rows';

import { BudgetCell, FailureCell, StateCell } from './project-cells';

const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-07T12:00:00.000Z');

const ROW: ProjectRow = {
  id: 'id',
  repo: '/me/app',
  name: 'app',
  state: 'paused',
  healthIssue: 77,
  lastPoll: '2026-12-07T10:00:00.000Z',
  strip: [],
  budget: null,
  openPrs: 0,
  attention: 0,
  lastFailure: { runId: 'r 1', title: 'Fix', reason: 'boom', at: '2026-12-06T12:00:00.000Z' },
};

const inRow = (cell: ReactNode) =>
  render(
    <table>
      <tbody>
        <tr>{cell}</tr>
      </tbody>
    </table>,
  );

describe('project cells', () => {
  it('names the health issue behind a pause and when the project was polled', () => {
    inRow(<StateCell row={ROW} state="paused" now={NOW} />);

    expect(screen.getByText('paused, issue #77')).toBeInTheDocument();
    expect(screen.getByText('polled 2h ago')).toBeInTheDocument();
  });

  it('shows a spent budget against its cap', () => {
    inRow(<BudgetCell budget={{ usedMs: 3 * HOUR, capMs: 2 * HOUR }} />);

    expect(screen.getByText('3h 00m of 2h 00m')).toBeInTheDocument();
  });

  it('links the last failure to its run page, with its reason and age', () => {
    inRow(<FailureCell row={ROW} now={NOW} />);

    expect(screen.getByRole('link', { name: 'Fix' })).toHaveAttribute('href', '/runs/r%201');
    expect(screen.getByText('boom')).toBeInTheDocument();
    expect(screen.getByText('1d ago')).toBeInTheDocument();
  });
});
