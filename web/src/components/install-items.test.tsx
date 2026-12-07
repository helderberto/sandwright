import { DropdownMenu, DropdownMenuContent } from '@/components/ui/dropdown-menu';
import { render, screen } from '@/test-support/testing-library';

import { InstallItems } from './install-items';

const renderItems = (overrides: { canInstall?: boolean; iosHint?: boolean } = {}) => {
  const install = vi.fn();
  const view = render(
    <DropdownMenu open>
      <DropdownMenuContent>
        <InstallItems prompt={{ canInstall: false, iosHint: false, install, ...overrides }} />
      </DropdownMenuContent>
    </DropdownMenu>,
  );
  return { ...view, install };
};

describe('InstallItems', () => {
  describe('Rendering', () => {
    it('adds nothing when there is no way to install', () => {
      renderItems();

      expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
      expect(screen.queryByText(/Add to Home Screen/)).not.toBeInTheDocument();
    });

    it('gives the iOS hint', () => {
      renderItems({ iosHint: true });

      expect(screen.getByText(/Share, then Add to Home Screen/)).toBeVisible();
    });
  });

  describe('User Interactions', () => {
    it('installs when picked', async () => {
      const { user, install } = renderItems({ canInstall: true });

      await user.click(screen.getByRole('menuitem', { name: 'Install app' }));

      expect(install).toHaveBeenCalledOnce();
    });
  });
});
