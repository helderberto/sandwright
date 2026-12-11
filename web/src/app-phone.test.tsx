import { App } from '@/app';
import { drag, setUpPhone } from '@/test-support/phone';
import { act, render, screen, within } from '@/test-support/testing-library';
import { addToken, posted } from '@/test-support/triage';

vi.mock('@/hooks/use-runs');

// Needs you opens on the inbox; review steps through it from the first run.
const review = async () => {
  const view = render(<App />);
  await view.user.click(screen.getByRole('button', { name: 'Review one by one' }));
  return view;
};

const card = () => screen.getByRole('article', { name: 'task-a' });

const holdOver = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });

beforeEach(() => {
  setUpPhone();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

describe('the phone layout', () => {
  describe('Rendering', () => {
    it('reviews Needs attention one run per screen, with the recommended step at the bottom', async () => {
      addToken();
      await review();

      expect(screen.getByRole('button', { name: /Needs you/ })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(within(card()).getByText("The batch's time budget ran out")).toBeInTheDocument();
      expect(screen.getByText('1 of 3')).toBeInTheDocument();
      expect(screen.queryByRole('article', { name: 'task-b' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    });

    it("shows the live connection's state at the top", () => {
      render(<App />);

      expect(within(screen.getByRole('banner')).getByText('Live')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('runs the recommended step from the bottom button, after 5 seconds to undo', async () => {
      addToken();
      const { user } = await review();

      await user.click(screen.getByRole('button', { name: 'Continue' }));

      expect(posted()).toStrictEqual([]);
      expect(screen.getByRole('article', { name: 'task-b' })).toBeInTheDocument();
      await holdOver();
      expect(posted()).toStrictEqual(['a/continue']);
    });

    it('runs the recommended step on a swipe right', async () => {
      addToken();
      await review();

      drag({ element: card(), from: [20, 200], to: [220, 205] });
      await holdOver();

      expect(posted()).toStrictEqual(['a/continue']);
    });

    it('resolves on a swipe left, and undo keeps the run', async () => {
      addToken();
      const { user } = await review();

      drag({ element: card(), from: [220, 200], to: [20, 205] });
      expect(screen.getByRole('article', { name: 'task-b' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Undo' }));
      await holdOver();

      expect(posted()).toStrictEqual([]);
      expect(card()).toBeInTheDocument();
    });

    it('opens the note box with the keyboard ready, and sends the note with Continue', async () => {
      addToken();
      const { user } = await review();

      await user.click(screen.getByRole('button', { name: 'Add a note' }));
      expect(screen.getByLabelText('Note for the next pass')).toHaveFocus();
      await user.keyboard('Use v2.');
      await user.click(screen.getByRole('button', { name: 'Continue' }));
      await holdOver();

      expect(fetch).toHaveBeenCalledWith(
        '/api/runs/a/continue',
        expect.objectContaining({ body: JSON.stringify({ note: 'Use v2.' }) }),
      );
    });

    it('moves between Needs you, Running and All from the bottom tab bar', async () => {
      vi.useRealTimers();
      const { user } = render(<App />);
      const tabs = screen.getByRole('navigation', { name: 'Views' });

      await user.click(within(tabs).getByRole('button', { name: /Running/ }));
      expect(screen.getByText('Nothing is running.')).toBeInTheDocument();
      await user.click(within(tabs).getByRole('button', { name: /All/ }));

      expect(screen.getByRole('button', { name: /task-c/ })).toBeInTheDocument();
      expect(within(tabs).getByRole('button', { name: /All/ })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });
  });

  describe('Edge Cases', () => {
    it('makes every tap target at least 44px', async () => {
      addToken();
      const { user } = await review();
      await user.click(screen.getByRole('button', { name: 'Add a note' }));
      await user.click(screen.getByRole('button', { name: 'Continue' }));

      const targets = [
        ...screen.getAllByRole('button'),
        ...screen.getAllByRole('link'),
        ...screen.queryAllByRole('textbox'),
      ];

      expect(targets.length).toBeGreaterThan(5);
      targets.forEach((target) => {
        expect(target.className).toMatch(/\bmin-h-11\b/);
        expect(target.className).toMatch(/\bmin-w-11\b/);
      });
      await holdOver();
      await holdOver();
    });

    it('acts on nothing without a write token: no step buttons, no swipe', async () => {
      await review();

      drag({ element: card(), from: [20, 200], to: [220, 205] });
      await holdOver();

      expect(posted()).toStrictEqual([]);
      expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    });
  });
});
