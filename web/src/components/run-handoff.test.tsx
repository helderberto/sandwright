import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/testing-library';

import { RunHandoff } from './run-handoff';

const NOTE = '## Done\n\nThe parser.\n\n## Next\n\nThe CLI flag.';

describe('RunHandoff', () => {
  describe('Rendering', () => {
    it('shows the latest handoff note, as untrusted agent text', () => {
      render(<RunHandoff run={makeRun({ handoff: { note: NOTE, failedCheck: null } })} />);

      const section = screen.getByRole('region', { name: 'Handoff note' });
      expect(section).toHaveTextContent('The CLI flag.');
      expect(screen.getByText(/the agent wrote it/i)).toBeInTheDocument();
    });

    it('renders a note that holds HTML as text, never as HTML', () => {
      render(
        <RunHandoff
          run={makeRun({
            handoff: { note: '<img src=x onerror=alert(1)> <b>Bold</b>', failedCheck: null },
          })}
        />,
      );

      expect(screen.getByText('<img src=x onerror=alert(1)> <b>Bold</b>')).toBeInTheDocument();
      expect(screen.queryByRole('img')).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('renders nothing for a run with no note', () => {
      render(<RunHandoff run={makeRun()} />);

      expect(screen.queryByRole('region', { name: 'Handoff note' })).toBeNull();
    });

    it('renders nothing for an empty note', () => {
      render(<RunHandoff run={makeRun({ handoff: { note: ' \n', failedCheck: null } })} />);

      expect(screen.queryByRole('region', { name: 'Handoff note' })).toBeNull();
    });
  });
});
