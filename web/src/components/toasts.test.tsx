import { act } from '@testing-library/react';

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
  });
});
