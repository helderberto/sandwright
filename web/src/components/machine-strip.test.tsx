import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { MachineStrip } from './machine-strip';

const running = (id: string) => makeRun({ id, status: 'running', finishedAt: null });

describe('MachineStrip', () => {
  describe('Rendering', () => {
    it('shows the agents running against the cap as a meter', () => {
      render(<MachineStrip runs={[running('a'), running('b')]} maxAgents={4} timeZone="UTC" />);
      const meter = screen.getByRole('meter', { name: 'Agents running' });
      expect(meter).toHaveAttribute('aria-valuenow', '2');
      expect(meter).toHaveAttribute('aria-valuemax', '4');
      expect(screen.getByText('2 of 4 running')).toBeInTheDocument();
    });

    it('shows only the running count without a cap', () => {
      render(<MachineStrip runs={[running('a')]} maxAgents={null} timeZone="UTC" />);
      expect(screen.getByText('1 running')).toBeInTheDocument();
      expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    });

    it('shows the plan limit while a run is paused', () => {
      const paused = makeRun({
        id: 'p',
        status: 'paused',
        finishedAt: null,
        resumesAt: '2026-12-07T18:00:00.000Z',
      });
      render(<MachineStrip runs={[paused]} maxAgents={null} timeZone="UTC" />);
      expect(screen.getByText('Plan limit · resumes 18:00')).toBeInTheDocument();
    });

    it('shows no plan line without a pause', () => {
      render(<MachineStrip runs={[running('a')]} maxAgents={2} timeZone="UTC" />);
      expect(screen.queryByText(/Plan limit/)).not.toBeInTheDocument();
    });

    it('marks running agents with the running colour', () => {
      render(<MachineStrip runs={[running('a')]} maxAgents={null} timeZone="UTC" />);
      expect(screen.getByText('1 running').previousElementSibling).toHaveClass('bg-status-running');
    });

    it('mutes the dot when nothing runs', () => {
      render(<MachineStrip runs={[]} maxAgents={null} timeZone="UTC" />);
      expect(screen.getByText('0 running').previousElementSibling).not.toHaveClass(
        'bg-status-running',
      );
    });

    it('is a plain line, not a box', () => {
      const { container } = render(
        <MachineStrip runs={[running('a')]} maxAgents={2} timeZone="UTC" />,
      );
      expect(container.firstElementChild).not.toHaveClass('border', 'bg-surface');
    });
  });
});
