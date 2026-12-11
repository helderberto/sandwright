import { render, screen } from '@/test-support/render';

import { ResolveForm } from './resolve-form';

describe('ResolveForm', () => {
  describe('User Interactions', () => {
    it('resolves with the reason given', async () => {
      const onResolve = vi.fn().mockResolvedValue(undefined);
      const { user } = render(<ResolveForm label="Resolve" onResolve={onResolve} />);

      await user.type(screen.getByLabelText('Reason (optional)'), ' fixed in 0.10.1 ');
      await user.click(screen.getByRole('button', { name: 'Resolve' }));

      expect(onResolve).toHaveBeenCalledWith('fixed in 0.10.1');
    });

    it('resolves with no reason when none is given', async () => {
      const onResolve = vi.fn().mockResolvedValue(undefined);
      const { user } = render(<ResolveForm label="Resolve" onResolve={onResolve} />);

      await user.click(screen.getByRole('button', { name: 'Resolve' }));

      expect(onResolve).toHaveBeenCalledWith(null);
    });
  });

  describe('Confirming', () => {
    it('asks with the count first, and resolves once confirmed', async () => {
      const onResolve = vi.fn().mockResolvedValue(undefined);
      const { user } = render(
        <ResolveForm label="Resolve all 3" confirm="Resolve 3 runs?" onResolve={onResolve} />,
      );

      await user.click(screen.getByRole('button', { name: 'Resolve all 3' }));

      expect(screen.getByRole('group', { name: 'Resolve 3 runs?' })).toBeInTheDocument();
      expect(onResolve).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Confirm' }));

      expect(onResolve).toHaveBeenCalledWith(null);
    });

    it('resolves nothing when cancelled', async () => {
      const onResolve = vi.fn().mockResolvedValue(undefined);
      const { user } = render(
        <ResolveForm label="Resolve all 3" confirm="Resolve 3 runs?" onResolve={onResolve} />,
      );

      await user.click(screen.getByRole('button', { name: 'Resolve all 3' }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onResolve).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Resolve all 3' })).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('waits for one resolve to end before another, then clears the reason', async () => {
      const done = Promise.withResolvers<undefined>();
      const onResolve = vi.fn().mockReturnValue(done.promise);
      const { user } = render(<ResolveForm label="Resolve" onResolve={onResolve} />);
      await user.type(screen.getByLabelText('Reason (optional)'), 'fixed');

      await user.click(screen.getByRole('button', { name: 'Resolve' }));

      const busy = screen.getByRole('button', { name: 'Resolving…' });
      expect(busy).toBeDisabled();
      expect(busy).toHaveAttribute('aria-busy', 'true');
      done.resolve(undefined);
      expect(await screen.findByRole('button', { name: 'Resolve' })).toBeEnabled();
      expect(screen.getByLabelText('Reason (optional)')).toHaveValue('');
      expect(onResolve).toHaveBeenCalledTimes(1);
    });
  });
});
