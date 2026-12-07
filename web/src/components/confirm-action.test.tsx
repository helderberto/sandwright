import { render, screen } from '@/test-support/render';

import { ConfirmAction } from './confirm-action';

const setup = () => {
  const onConfirm = vi.fn().mockResolvedValue(undefined);
  const view = render(
    <ConfirmAction label="Retry all 3" question="Retry 3 runs?" onConfirm={onConfirm} />,
  );
  return { ...view, onConfirm };
};

describe('ConfirmAction', () => {
  describe('Rendering', () => {
    it('shows only its button until pressed', () => {
      setup();

      expect(screen.getByRole('button', { name: 'Retry all 3' })).toBeInTheDocument();
      expect(screen.queryByText('Retry 3 runs?')).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('asks with the count, and acts only once confirmed', async () => {
      const { user, onConfirm } = setup();

      await user.click(screen.getByRole('button', { name: 'Retry all 3' }));

      expect(screen.getByRole('group', { name: 'Retry 3 runs?' })).toBeInTheDocument();
      expect(onConfirm).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Confirm' }));

      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole('button', { name: 'Retry all 3' })).toBeInTheDocument();
    });

    it('does nothing when cancelled', async () => {
      const { user, onConfirm } = setup();

      await user.click(screen.getByRole('button', { name: 'Retry all 3' }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onConfirm).not.toHaveBeenCalled();
      expect(screen.queryByText('Retry 3 runs?')).toBeNull();
    });
  });
});
