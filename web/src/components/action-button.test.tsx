import { render, screen } from '@/test-support/render';

import { ActionButton } from './action-button';
import { PendingContext } from './pending-context';

describe('ActionButton', () => {
  describe('Rendering', () => {
    it('shows its label and is ready when nothing is in flight', () => {
      render(<ActionButton pendingLabel="Continuing…">Continue</ActionButton>);

      const button = screen.getByRole('button', { name: 'Continue' });
      expect(button).toBeEnabled();
      expect(button).not.toHaveAttribute('aria-busy');
    });

    it('is disabled and busy, with its present-participle label, while pending', () => {
      render(
        <ActionButton pending pendingLabel="Continuing…">
          Continue
        </ActionButton>,
      );

      const button = screen.getByRole('button', { name: 'Continuing…' });
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('is busy while a write it waits for is in flight, and ready after', () => {
      const button = (
        <ActionButton busyKeys={['continue:a']} pendingLabel="Continuing…">
          Continue
        </ActionButton>
      );
      const { rerender } = render(
        <PendingContext value={new Set(['continue:a'])}>{button}</PendingContext>,
      );
      expect(screen.getByRole('button', { name: 'Continuing…' })).toBeDisabled();

      rerender(<PendingContext value={new Set()}>{button}</PendingContext>);

      expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
    });
  });

  describe('User Interactions', () => {
    it('sends no click while pending', async () => {
      const onClick = vi.fn();
      const { user } = render(
        <ActionButton pending pendingLabel="Continuing…" onClick={onClick}>
          Continue
        </ActionButton>,
      );

      await user.click(screen.getByRole('button', { name: 'Continuing…' }));

      expect(onClick).not.toHaveBeenCalled();
    });
  });
});
