import { render, screen } from '@/test-support/render';

import { OutcomeStrip } from './outcome-strip';

describe('OutcomeStrip', () => {
  describe('Rendering', () => {
    it('names every outcome in its text alternative', () => {
      render(
        <OutcomeStrip
          outcomes={[
            { runId: 'a', outcome: 'merged' },
            { runId: 'b', outcome: 'attention' },
          ]}
        />,
      );
      expect(
        screen.getByRole('img', { name: 'Last 2 runs: merged, needs attention' }),
      ).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing before any run finished', () => {
      render(<OutcomeStrip outcomes={[]} />);
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
  });
});
