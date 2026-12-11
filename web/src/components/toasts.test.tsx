import { act } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { render, screen } from '@/test-support/render';

import { Toasts } from './toasts';

const TOASTS = [
  { id: 1, kind: 'success', text: 'Resolved a.' },
  { id: 2, kind: 'error', text: 'b is done: only a failed run can be resolved.' },
] as const;

describe('Toasts', () => {
  describe('Rendering', () => {
    it('shows a result as a status, and a refusal as an alert with its reason', () => {
      render(<Toasts toasts={TOASTS} onDismiss={() => undefined} />);

      expect(screen.getByRole('status')).toHaveTextContent('Resolved a.');
      expect(screen.getByRole('alert')).toHaveTextContent(
        'b is done: only a failed run can be resolved.',
      );
    });
  });

  describe('User Interactions', () => {
    it('dismisses a toast', async () => {
      const onDismiss = vi.fn();
      const { user } = render(<Toasts toasts={TOASTS} onDismiss={onDismiss} />);

      await user.click(screen.getAllByRole('button', { name: 'Dismiss' })[1] ?? document.body);

      expect(onDismiss).toHaveBeenCalledWith(2);
    });

    it('undoes an action from its toast, and dismisses it', async () => {
      const undo = vi.fn();
      const onDismiss = vi.fn();
      const { user } = render(
        <Toasts
          toasts={[{ id: 3, kind: 'success', text: 'Resolved a.', undo }]}
          onDismiss={onDismiss}
        />,
      );

      await user.click(screen.getByRole('button', { name: 'Undo' }));

      expect(undo).toHaveBeenCalledOnce();
      expect(onDismiss).toHaveBeenCalledWith(3);
    });
  });

  describe('Edge Cases', () => {
    it('shows a loading toast as a busy polite status that never goes by itself', () => {
      vi.useFakeTimers();
      const onDismiss = vi.fn();
      render(
        <Toasts
          toasts={[{ id: 4, kind: 'loading', text: 'Continuing #1…' }]}
          onDismiss={onDismiss}
        />,
      );

      act(() => {
        vi.advanceTimersByTime(60_000);
      });

      expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
      expect(onDismiss).not.toHaveBeenCalled();
      vi.useRealTimers();
    });

    it('folds a long refusal to two lines, and expands it on request', async () => {
      const { user } = render(
        <Toasts
          toasts={[{ id: 5, kind: 'error', text: `${'a run is already starting. '.repeat(5)}` }]}
          onDismiss={() => undefined}
        />,
      );

      await user.click(screen.getByRole('button', { name: 'Show more' }));

      expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('offers no way to fold a short refusal', () => {
      render(<Toasts toasts={[TOASTS[1]]} onDismiss={() => undefined} />);

      expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
    });

    it('offers no Undo on a toast without one', () => {
      render(<Toasts toasts={TOASTS} onDismiss={() => undefined} />);

      expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    });

    it('lets a result go by itself, and keeps a refusal until dismissed', async () => {
      vi.useFakeTimers();
      const onDismiss = vi.fn();
      const { user } = render(<Toasts toasts={TOASTS} onDismiss={onDismiss} />);

      act(() => {
        vi.advanceTimersByTime(60_000);
      });

      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(onDismiss).toHaveBeenCalledWith(1);
      vi.useRealTimers();
      await user.click(screen.getAllByRole('button', { name: 'Dismiss' })[1] ?? document.body);
      expect(onDismiss).toHaveBeenCalledWith(2);
    });

    it('holds a result while the pointer or focus is on it, and lets it go after', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const user = userEvent.setup({ delay: null });
      const onDismiss = vi.fn();
      render(<Toasts toasts={[TOASTS[0]]} onDismiss={onDismiss} />);
      const toast = screen.getByRole('status');

      await user.hover(toast);
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(onDismiss).not.toHaveBeenCalled();

      await user.unhover(toast);
      act(() => {
        vi.advanceTimersByTime(60_000);
      });
      expect(onDismiss).toHaveBeenCalledWith(1);
      vi.useRealTimers();
    });

    it('gives a toast with Undo longer than a plain result', () => {
      vi.useFakeTimers();
      const onDismiss = vi.fn();
      render(
        <Toasts
          toasts={[TOASTS[0], { id: 3, kind: 'success', text: 'Resolved c.', undo: vi.fn() }]}
          onDismiss={onDismiss}
        />,
      );

      act(() => {
        vi.advanceTimersByTime(5_000);
      });
      expect(onDismiss).toHaveBeenCalledWith(1);
      expect(onDismiss).not.toHaveBeenCalledWith(3);

      act(() => {
        vi.advanceTimersByTime(5_000);
      });
      expect(onDismiss).toHaveBeenCalledWith(3);
      vi.useRealTimers();
    });

    it('lets a toast go when its own time is up, such as a hold that has sent', () => {
      vi.useFakeTimers();
      const onDismiss = vi.fn();
      render(
        <Toasts
          toasts={[
            { id: 4, kind: 'success', text: 'Continuing #33.', undo: vi.fn(), lasts: 2_000 },
          ]}
          onDismiss={onDismiss}
        />,
      );

      act(() => {
        vi.advanceTimersByTime(2_000);
      });
      expect(onDismiss).toHaveBeenCalledWith(4);
      vi.useRealTimers();
    });
  });
});
