import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/testing-library';

import { TriageRun } from './triage-run';

const LINES = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`);

const RUN = makeRun({
  id: 'a',
  name: 'task-a',
  status: 'failed',
  error: 'Budget exceeded',
  reviews: [
    {
      round: 1,
      at: '2026-12-07T10:00:00Z',
      verdict: 'changes',
      findings: [{ file: 'src/a.ts', line: 3, problem: 'Off by one.' }],
    },
  ],
});

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json({ lines: LINES }))),
  );
});

describe('TriageRun', () => {
  describe('Rendering', () => {
    it('shows the run, why it stopped, the step to take and the review', () => {
      render(<TriageRun run={RUN} note={null} />);

      expect(screen.getByRole('heading', { name: 'task-a' })).toBeInTheDocument();
      expect(screen.getByText(/Next:/)).toBeInTheDocument();
      expect(screen.getByText('Recommended:')).toBeInTheDocument();
      expect(screen.getByText('Off by one.')).toBeInTheDocument();
    });

    it('shows only the last 20 log lines', async () => {
      render(<TriageRun run={RUN} note={null} />);

      const log = await screen.findByText(/line 30/);
      expect(log.textContent?.split('\n')).toStrictEqual(LINES.slice(-20));
    });
  });

  describe('User Interactions', () => {
    it('passes what is typed in the note box on', async () => {
      const onChange = vi.fn();
      const { user } = render(<TriageRun run={RUN} note={{ text: '', onChange }} />);

      await user.type(screen.getByLabelText('Note for the next pass'), 'v');

      expect(onChange).toHaveBeenCalledWith('v');
    });
  });

  describe('Edge Cases', () => {
    it('has no note box when the run cannot continue', () => {
      render(<TriageRun run={RUN} note={null} />);

      expect(screen.queryByLabelText('Note for the next pass')).toBeNull();
    });
  });
});
