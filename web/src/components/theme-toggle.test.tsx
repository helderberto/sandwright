// @vitest-environment jsdom
import { PALETTE_STORAGE_KEY, PALETTES } from '@/lib/palettes';
import { render, screen, within } from '@/test-support/testing-library';

import { ThemeToggle } from './theme-toggle';

const root = document.documentElement;

const openMenu = async () => {
  const setPreference = vi.fn();
  const { user } = render(<ThemeToggle preference="system" setPreference={setPreference} />);
  await user.click(screen.getByRole('button', { name: 'Appearance: System' }));
  return { user, setPreference };
};

afterEach(() => {
  window.localStorage.clear();
  root.removeAttribute('data-palette');
});

describe('ThemeToggle', () => {
  describe('Rendering', () => {
    it('lists every palette by name with a swatch, under a Palette group', async () => {
      await openMenu();

      const group = screen.getByRole('group', { name: 'Palette' });
      const items = within(group).getAllByRole('menuitemradio');
      expect(items.map((item) => item.textContent)).toEqual(
        PALETTES.map((palette) => palette.name),
      );
      expect(items.slice(0, 3).map((item) => item.textContent)).toEqual([
        'Sand',
        'Graphite',
        'High contrast',
      ]);
      items.forEach((item) => {
        expect(within(item).getByTestId('swatch')).toBeDefined();
      });
    });

    it('renders every palette swatch without a console error', async () => {
      const error = vi.spyOn(console, 'error');
      await openMenu();

      expect(screen.getAllByTestId('swatch')).toHaveLength(PALETTES.length);
      expect(error).not.toHaveBeenCalled();
    });

    it('marks the current palette', async () => {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, 'graphite');
      await openMenu();

      expect(
        screen.getByRole('menuitemradio', { name: 'Graphite' }).getAttribute('aria-checked'),
      ).toBe('true');
      expect(screen.getByRole('menuitemradio', { name: 'Sand' }).getAttribute('aria-checked')).toBe(
        'false',
      );
    });
  });

  describe('User Interactions', () => {
    it('applies and stores a chosen palette', async () => {
      const { user } = await openMenu();

      await user.click(screen.getByRole('menuitemradio', { name: 'Graphite' }));

      expect(root.dataset.palette).toBe('graphite');
      expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe('graphite');
    });

    it('selects High contrast', async () => {
      const { user } = await openMenu();

      await user.click(screen.getByRole('menuitemradio', { name: 'High contrast' }));

      expect(root.dataset.palette).toBe('high-contrast');
      expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe('high-contrast');
    });

    it('still changes the mode', async () => {
      const { user, setPreference } = await openMenu();

      await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }));

      expect(setPreference).toHaveBeenCalledWith('dark');
    });
  });
});
