import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/testing-library';

import { RunProposal } from './run-proposal';

const PROPOSAL = 'In `.github/workflows/ci.yml`, set:\n\n    timeout-minutes: 30';

describe('RunProposal', () => {
  describe('Rendering', () => {
    it('shows the proposal for a person to apply', () => {
      render(<RunProposal run={makeRun({ proposal: PROPOSAL })} />);

      const section = screen.getByRole('region', { name: 'Proposal' });
      expect(section).toHaveTextContent('timeout-minutes: 30');
      expect(screen.getByText(/apply it to the branch yourself/i)).toBeInTheDocument();
    });

    it('renders a proposal that holds HTML as text, never as HTML', () => {
      render(
        <RunProposal run={makeRun({ proposal: '<img src=x onerror=alert(1)> <b>Bold</b>' })} />,
      );

      expect(screen.getByText('<img src=x onerror=alert(1)> <b>Bold</b>')).toBeInTheDocument();
      expect(screen.queryByRole('img')).toBeNull();
      expect(screen.queryByText('Bold')).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('renders nothing for a run with no proposal', () => {
      render(<RunProposal run={makeRun()} />);

      expect(screen.queryByRole('region', { name: 'Proposal' })).toBeNull();
    });
  });
});
