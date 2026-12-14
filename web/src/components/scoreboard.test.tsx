import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/render';

import { Scoreboard } from './scoreboard';

const now = Date.parse('2026-01-10T12:00:00.000Z');

const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };

const pass = {
  number: 1,
  reason: 'first',
  prompt: 'Fix it.',
  startedAt: '2026-01-10T10:00:00.000Z',
  endedAt: null,
  costUsd: 2,
} as const;

describe('Scoreboard', () => {
  it('lists each agent and model with its merged rate, cost per merged PR and rework passes', () => {
    const runs = [
      makeRun({
        id: 'a',
        agent: 'codex',
        model: 'gpt-x',
        batch: MERGE,
        startedAt: '2026-01-10T10:00:00.000Z',
        passes: [pass, { ...pass, number: 2, reason: 'check-failed' }],
      }),
    ];

    render(<Scoreboard runs={runs} now={now} window="24h" />);

    const row = within(screen.getByRole('region', { name: 'Scoreboard' })).getByRole('listitem', {
      name: /codex/,
    });
    expect(within(row).getByText('gpt-x')).toBeDefined();
    expect(within(row).getByText('1 of 1 (100%)')).toBeDefined();
    expect(within(row).getByText('$4.00')).toBeDefined();
    expect(within(row).getByText('1')).toBeDefined();
  });

  it('shows nothing before the runs load, or when none finished in the window', () => {
    const { container, rerender } = render(<Scoreboard runs={null} now={now} window="24h" />);
    expect(container.textContent).toBe('');

    rerender(
      <Scoreboard
        runs={[makeRun({ startedAt: '2025-01-01T00:00:00.000Z' })]}
        now={now}
        window="24h"
      />,
    );
    expect(container.textContent).toBe('');
  });
});
