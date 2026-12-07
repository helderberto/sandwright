import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { PlanLimitBanner } from './plan-limit-banner';

describe('PlanLimitBanner', () => {
  describe('Rendering', () => {
    it('says how many runs the plan limit paused', () => {
      const paused = makeRun({ status: 'paused', finishedAt: null, resumesAt: null });
      render(<PlanLimitBanner runs={[paused, { ...paused, id: 'run-2' }]} />);

      expect(screen.getByRole('status')).toHaveTextContent(
        'Claude plan limit reached. 2 runs paused, trying again every 15 minutes',
      );
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing when no run is paused', () => {
      render(<PlanLimitBanner runs={[makeRun({ status: 'running' })]} />);

      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });
});
