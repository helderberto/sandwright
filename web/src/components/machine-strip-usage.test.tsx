import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { MachineStrip } from './machine-strip';

const now = Date.parse('2026-12-07T15:00:00.000Z');

const usage = {
  recordedAt: '2026-12-07T14:48:00.000Z',
  fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T18:00:00.000Z' },
  sevenDay: { usedPercentage: 30, resetsAt: '2026-12-14T09:00:00.000Z' },
};

describe('MachineStrip plan usage', () => {
  describe('Rendering', () => {
    it('shows each window with its reset, and how old the numbers are', () => {
      render(<MachineStrip runs={[]} maxAgents={null} usage={usage} now={now} timeZone="UTC" />);

      const line = screen.getByText('5h: 62%, resets 18:00 · week: 30%, resets Mon');
      expect(screen.getByText('as of 12m ago')).toBeInTheDocument();
      expect(line.closest('[data-stale]')).toHaveAttribute('data-stale', 'false');
    });

    it('greys the numbers once they are older than an hour', () => {
      const old = { ...usage, recordedAt: '2026-12-07T12:00:00.000Z' };
      render(<MachineStrip runs={[]} maxAgents={null} usage={old} now={now} timeZone="UTC" />);

      const line = screen.getByText('5h: 62%, resets 18:00 · week: 30%, resets Mon');
      expect(screen.getByText('as of 3h ago')).toBeInTheDocument();
      expect(line.closest('[data-stale]')).toHaveAttribute('data-stale', 'true');
      expect(line.closest('[data-stale]')).toHaveClass('text-muted-foreground/60');
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing about usage when none is recorded', () => {
      render(<MachineStrip runs={[]} maxAgents={null} usage={null} now={now} timeZone="UTC" />);

      expect(screen.queryByText(/5h:|week:/)).not.toBeInTheDocument();
      expect(screen.queryByText(/as of/)).not.toBeInTheDocument();
    });

    it('shows the plan limit pause instead of the usage while runs are paused', () => {
      const paused = makeRun({
        id: 'p',
        status: 'paused',
        finishedAt: null,
        resumesAt: '2026-12-07T18:00:00.000Z',
      });
      render(
        <MachineStrip runs={[paused]} maxAgents={null} usage={usage} now={now} timeZone="UTC" />,
      );

      expect(screen.getByText('Plan limit · resumes 18:00')).toBeInTheDocument();
      expect(screen.queryByText(/5h:|week:/)).not.toBeInTheDocument();
    });
  });
});
