import { render, screen } from '@/test-support/render';

import { PinButton } from './pin-button';

describe('PinButton', () => {
  describe('Rendering', () => {
    it('names the project and says whether it is pinned', () => {
      render(<PinButton label="web" pinned onClick={vi.fn()} />);

      expect(screen.getByRole('button', { name: 'Pin web' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('reads as not pressed while unpinned', () => {
      render(<PinButton label="web" pinned={false} onClick={vi.fn()} />);

      expect(screen.getByRole('button', { name: 'Pin web' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    });
  });

  describe('User Interactions', () => {
    it('reports a click', async () => {
      const onClick = vi.fn();
      const { user } = render(<PinButton label="web" pinned={false} onClick={onClick} />);

      await user.click(screen.getByRole('button', { name: 'Pin web' }));

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});
