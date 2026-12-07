import { App } from '@/app';
import { render, screen, within } from '@/test-support/testing-library';
import { addToken, posted, setUpTriage } from '@/test-support/triage';

vi.mock('@/hooks/use-runs');

const triage = () => screen.getByRole('dialog', { name: 'Triage' });

const openTriage = async () => {
  addToken();
  const view = render(<App />);
  await view.user.keyboard('t');
  return view;
};

beforeEach(setUpTriage);

describe('triage mode', () => {
  describe('Rendering', () => {
    it('opens with t on Needs attention, on the first run, with the counter', async () => {
      await openTriage();

      expect(within(triage()).getByRole('heading', { name: 'task-a' })).toBeInTheDocument();
      expect(within(triage()).getByText('1 of 3')).toBeInTheDocument();
    });

    it('shows why the run stopped and the end of its log', async () => {
      await openTriage();

      expect(within(triage()).getByText(/Next:/)).toBeInTheDocument();
      expect(await within(triage()).findByText(/step two/)).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('opens from the Triage button', async () => {
      addToken();
      const { user } = render(<App />);

      await user.click(screen.getByRole('button', { name: 'Triage' }));

      expect(within(triage()).getByText('1 of 3')).toBeInTheDocument();
    });

    it.each([
      ['c', 'a/continue'],
      ['r', 'a/retry'],
      ['e', 'a/resolve'],
    ])('acts with %s, then opens the next run', async (key, action) => {
      const { user } = await openTriage();

      await user.keyboard(key);

      expect(posted()).toStrictEqual([action]);
      expect(within(triage()).getByRole('heading', { name: 'task-b' })).toBeInTheDocument();
      expect(within(triage()).getByText('2 of 3')).toBeInTheDocument();
    });

    it('skips with n and goes back with p, acting on nothing', async () => {
      const { user } = await openTriage();

      await user.keyboard('n');
      expect(within(triage()).getByText('2 of 3')).toBeInTheDocument();
      await user.keyboard('p');

      expect(within(triage()).getByRole('heading', { name: 'task-a' })).toBeInTheDocument();
      expect(posted()).toStrictEqual([]);
    });

    it('acts with the buttons too', async () => {
      const { user } = await openTriage();

      await user.click(within(triage()).getByRole('button', { name: 'Retry' }));

      expect(posted()).toStrictEqual(['a/retry']);
      expect(within(triage()).getByText('2 of 3')).toBeInTheDocument();
    });

    it('says when none are left, and goes back to the list', async () => {
      const { user } = await openTriage();

      await user.keyboard('rrr');
      expect(within(triage()).getByText('No runs left to triage.')).toBeInTheDocument();
      await user.click(within(triage()).getByRole('button', { name: 'Back to Needs attention' }));

      expect(screen.queryByRole('dialog', { name: 'Triage' })).toBeNull();
    });

    it('leaves with Esc', async () => {
      const { user } = await openTriage();

      await user.keyboard('{Escape}');

      expect(screen.queryByRole('dialog', { name: 'Triage' })).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('keeps t for the appearance on the other tabs', async () => {
      window.history.replaceState(null, '', '/');
      const { user } = render(<App />);

      await user.keyboard('t');

      expect(screen.queryByRole('dialog', { name: 'Triage' })).toBeNull();
    });
  });
});
