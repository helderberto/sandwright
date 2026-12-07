import { TooltipProvider } from '@/components/ui/tooltip';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { RunRow } from './run-row';

const now = Date.parse('2026-01-10T10:15:00.000Z');

const renderRow = (run: RunRecord) =>
  render(
    <TooltipProvider>
      <ul>
        <RunRow run={run} now={now} last={false} selected={false} onOpen={() => {}} />
      </ul>
    </TooltipProvider>,
  );

describe('RunRow', () => {
  it('shows the pass a running run is on, of its most', () => {
    renderRow(makeRun({ status: 'running', finishedAt: null, currentPass: 2, maxIterations: 10 }));

    expect(screen.getByText('pass 2 of 10')).toBeDefined();
  });

  it('shows no pass once the run has finished', () => {
    renderRow(makeRun({ status: 'done', currentPass: 2 }));

    expect(screen.queryByText(/^pass \d/)).toBeNull();
  });

  it('shows no pass for a running run recorded before passes were', () => {
    renderRow(makeRun({ status: 'running', finishedAt: null, currentPass: null }));

    expect(screen.queryByText(/^pass \d/)).toBeNull();
  });

  it('says when a paused run resumes', () => {
    renderRow(makeRun({ status: 'paused', finishedAt: null, resumesAt: null }));

    expect(screen.getByText('Plan limit reached, tries again every 15 minutes')).toBeDefined();
    expect(screen.getAllByText('Paused').length).toBeGreaterThan(0);
  });
});
