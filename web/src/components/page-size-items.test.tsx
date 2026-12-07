import { DropdownMenu, DropdownMenuContent } from '@/components/ui/dropdown-menu';
import { render, screen } from '@/test-support/render';

import { PageSizeItems } from './page-size-items';

const renderItems = () => {
  const setSize = vi.fn();
  const view = render(
    <DropdownMenu open>
      <DropdownMenuContent>
        <PageSizeItems setting={{ size: 100, setSize }} />
      </DropdownMenuContent>
    </DropdownMenu>,
  );
  return { ...view, setSize };
};

describe('PageSizeItems', () => {
  describe('Rendering', () => {
    it('marks the current page size', () => {
      renderItems();

      expect(screen.getByRole('menuitemradio', { name: '100' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });
  });

  describe('User Interactions', () => {
    it('sets the size picked', async () => {
      const { user, setSize } = renderItems();

      await user.click(screen.getByRole('menuitemradio', { name: '500' }));

      expect(setSize).toHaveBeenCalledWith(500);
    });
  });
});
