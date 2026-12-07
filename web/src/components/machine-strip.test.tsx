import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { MachineStrip } from './machine-strip';

const running = (id: string) => makeRun({ id, status: 'running', finishedAt: null });
const queued = (id: string) => makeRun({ id, status: 'queued', startedAt: null, finishedAt: null });

describe('MachineStrip', () => {
  describe('Rendering', () => {
    it('shows the agents running against the cap as a meter', () => {
      render(
        <MachineStrip
          runs={[running('a'), running('b')]}
          maxAgents={4}
          usage={null}
          now={0}
          timeZone="UTC"
        />,
      );
      const meter = screen.getByRole('meter', { name: 'Agents running' });
      expect(meter).toHaveAttribute('aria-valuenow', '2');
      expect(meter).toHaveAttribute('aria-valuemax', '4');
      expect(screen.getByText('2 of 4 agents active · 0 queued')).toBeInTheDocument();
      expect(screen.getByText('Across all projects')).toBeInTheDocument();
      expect(screen.queryByText(/free agent/)).not.toBeInTheDocument();
    });

    it('says queued runs wait for a free agent when the machine is full', () => {
      const runs = [running('a'), running('b'), queued('c'), queued('d')];
      render(<MachineStrip runs={runs} maxAgents={2} usage={null} now={0} timeZone="UTC" />);
      expect(screen.getByText('2 of 2 agents active · 2 queued')).toBeInTheDocument();
      expect(screen.getByText('Full · queued runs wait for a free agent')).toBeInTheDocument();
    });

    it('shows only the active count and the queue without a cap', () => {
      render(
        <MachineStrip
          runs={[running('a'), queued('b')]}
          maxAgents={null}
          usage={null}
          now={0}
          timeZone="UTC"
        />,
      );
      expect(screen.getByText('1 agent active · 1 queued')).toBeInTheDocument();
      expect(screen.queryByRole('meter')).not.toBeInTheDocument();
      expect(screen.queryByText(/free agent/)).not.toBeInTheDocument();
    });

    it('shows the plan limit while a run is paused', () => {
      const paused = makeRun({
        id: 'p',
        status: 'paused',
        finishedAt: null,
        resumesAt: '2026-12-07T18:00:00.000Z',
      });
      render(<MachineStrip runs={[paused]} maxAgents={null} usage={null} now={0} timeZone="UTC" />);
      expect(screen.getByText('Plan limit · resumes 18:00')).toBeInTheDocument();
    });

    it('shows no plan line without a pause', () => {
      render(
        <MachineStrip runs={[running('a')]} maxAgents={2} usage={null} now={0} timeZone="UTC" />,
      );
      expect(screen.queryByText(/Plan limit/)).not.toBeInTheDocument();
    });

    it('marks running agents with the running colour', () => {
      render(
        <MachineStrip runs={[running('a')]} maxAgents={null} usage={null} now={0} timeZone="UTC" />,
      );
      expect(screen.getByText('1 agent active · 0 queued').previousElementSibling).toHaveClass(
        'bg-status-running',
      );
    });

    it('mutes the dot when nothing runs', () => {
      render(<MachineStrip runs={[]} maxAgents={null} usage={null} now={0} timeZone="UTC" />);
      expect(screen.getByText('0 agents active · 0 queued').previousElementSibling).not.toHaveClass(
        'bg-status-running',
      );
    });

    it('is a plain line, not a box', () => {
      const { container } = render(
        <MachineStrip runs={[running('a')]} maxAgents={2} usage={null} now={0} timeZone="UTC" />,
      );
      expect(container.firstElementChild).not.toHaveClass('border', 'bg-surface');
    });
  });
});
