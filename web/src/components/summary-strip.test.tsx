import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/render';

import { SummaryStrip } from './summary-strip';

const now = Date.parse('2026-01-10T12:00:00.000Z');

const pass = {
  number: 1,
  reason: 'first',
  prompt: 'Fix it.',
  startedAt: '2026-01-10T10:00:00.000Z',
  endedAt: null,
} as const;

const choice = { value: '24h', change: () => {} } as const;

describe('SummaryStrip', () => {
  it('shows the estimated cost of the runs in the window', () => {
    const runs = [
      makeRun({
        id: 'a',
        startedAt: '2026-01-10T10:00:00.000Z',
        passes: [{ ...pass, costUsd: 2 }],
      }),
      makeRun({
        id: 'b',
        startedAt: '2026-01-10T11:00:00.000Z',
        passes: [{ ...pass, costUsd: 1 }],
      }),
      makeRun({
        id: 'c',
        startedAt: '2026-01-05T10:00:00.000Z',
        passes: [{ ...pass, costUsd: 9 }],
      }),
    ];

    render(<SummaryStrip runs={runs} now={now} choice={choice} />);

    expect(screen.getByText('Cost: $3.00, estimated, at list price')).toBeDefined();
  });

  it('shows no cost when no run in the window reported one', () => {
    render(<SummaryStrip runs={[makeRun()]} now={now} choice={choice} />);

    expect(screen.queryByText(/estimated, at list price/)).toBeNull();
  });

  it('shows one row of six counts, with none repeated', () => {
    const runs = [
      makeRun({ id: 'a', status: 'running', startedAt: '2026-01-10T11:00:00.000Z' }),
      makeRun({ id: 'b', status: 'failed', startedAt: '2026-01-10T10:00:00.000Z' }),
    ];

    render(<SummaryStrip runs={runs} now={now} choice={choice} />);

    const names = within(screen.getByRole('region', { name: 'Summary' }))
      .getAllByRole('group')
      .map((group) => group.getAttribute('aria-label'))
      .filter((name) => name !== 'Summary window');
    expect(names).toEqual([
      'Running',
      'Queued',
      'Needs attention',
      'Landed',
      'First try',
      'Runs started',
    ]);
    expect(screen.queryByRole('region', { name: 'Tiles' })).toBeNull();
  });
});
