import { render, screen } from '@/test-support/testing-library';

import { SettingsInstall } from './settings-install';

const prompt = (overrides: { canInstall?: boolean; iosHint?: boolean } = {}) => ({
  canInstall: false,
  iosHint: false,
  install: vi.fn(),
  ...overrides,
});

describe('SettingsInstall', () => {
  describe('Rendering', () => {
    it('renders nothing when there is no way to install', () => {
      render(<SettingsInstall prompt={prompt()} />);

      expect(screen.queryByRole('region', { name: 'Install' })).not.toBeInTheDocument();
    });

    it('gives the iOS hint without a button', () => {
      render(<SettingsInstall prompt={prompt({ iosHint: true })} />);

      expect(screen.getByText(/Share, then Add to Home Screen/)).toBeVisible();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('installs on click', async () => {
      const offered = prompt({ canInstall: true });
      const { user } = render(<SettingsInstall prompt={offered} />);

      await user.click(screen.getByRole('button', { name: 'Install app' }));

      expect(offered.install).toHaveBeenCalledOnce();
    });
  });
});
