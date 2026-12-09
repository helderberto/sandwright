import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/render';

import { StatTiles } from './stat-tiles';

const now = Date.parse('2026-01-10T12:00:00.000Z');

describe('StatTiles', () => {
  it('shows each tile for the runs in the window', () => {
    const runs = [
      makeRun({ id: 'a', status: 'running', startedAt: '2026-01-10T11:00:00.000Z' }),
      makeRun({ id: 'b', status: 'failed', startedAt: '2026-01-10T10:00:00.000Z' }),
      makeRun({ id: 'c', status: 'failed', startedAt: '2026-01-01T10:00:00.000Z' }),
    ];

    render(<StatTiles runs={runs} window="24h" now={now} />);

    expect(within(screen.getByRole('group', { name: 'Running now' })).getByText('1')).toBeDefined();
    expect(
      within(screen.getByRole('group', { name: 'Runs started' })).getByText('2'),
    ).toBeDefined();
    expect(
      within(screen.getByRole('group', { name: 'Need attention' })).getByText('1'),
    ).toBeDefined();
    expect(
      within(screen.getByRole('group', { name: 'Success rate' })).getByText('0%'),
    ).toBeDefined();
    expect(within(screen.getByRole('group', { name: 'First try' })).getByText('–')).toBeDefined();
  });
});
