import { App } from '@/app';
import { render, screen, within } from '@/test-support/testing-library';
import { addToken, posted, setUpTriage } from '@/test-support/triage';

vi.mock('@/hooks/use-runs');

const triage = () => screen.getByRole('dialog', { name: 'Triage' });

beforeEach(setUpTriage);

describe('triage mode actions', () => {
  describe('User Interactions', () => {
    it('sends the note typed in triage with Continue', async () => {
      addToken();
      const { user } = render(<App />);
      await user.keyboard('t');

      await user.type(within(triage()).getByLabelText('Note for the next pass'), 'Use v2.');
      await user.click(within(triage()).getByRole('button', { name: 'Continue' }));

      expect(fetch).toHaveBeenCalledWith(
        '/api/runs/a/continue',
        expect.objectContaining({ body: JSON.stringify({ note: 'Use v2.' }) }),
      );
      expect(within(triage()).getByText('2 of 3')).toBeInTheDocument();
    });

    it('asks before x discards, then discards and moves on', async () => {
      addToken();
      const { user } = render(<App />);
      await user.keyboard('t');

      await user.keyboard('x');
      expect(posted()).toStrictEqual([]);
      await user.click(screen.getByRole('button', { name: 'Discard' }));

      expect(fetch).toHaveBeenCalledWith(
        '/api/runs/a/discard',
        expect.objectContaining({ body: JSON.stringify({ confirm: true }) }),
      );
      expect(within(triage()).getByText('2 of 3')).toBeInTheDocument();
    });

    it('stays on the run when the discard is cancelled', async () => {
      addToken();
      const { user } = render(<App />);
      await user.keyboard('t');

      await user.keyboard('x');
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(posted()).toStrictEqual([]);
      expect(within(triage()).getByText('1 of 3')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('acts on nothing without the write guard, as in LAN mode', async () => {
      const { user } = render(<App />);
      await user.keyboard('t');

      await user.keyboard('crex');

      expect(posted()).toStrictEqual([]);
      expect(within(triage()).queryByRole('button', { name: /Continue|Retry|Resolve/ })).toBeNull();
      expect(within(triage()).getByText('1 of 3')).toBeInTheDocument();
    });
  });
});
