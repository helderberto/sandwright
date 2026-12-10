// @vitest-environment jsdom
import { PALETTES } from '@/lib/palettes';
import { render, screen, within } from '@/test-support/testing-library';

import { ThemeGrid } from './theme-grid';

const renderGrid = (onChange = vi.fn()) => {
  render(<ThemeGrid palette="sand" onChange={onChange} />);
  return onChange;
};

describe('ThemeGrid', () => {
  describe('Rendering', () => {
    it('offers every palette as a radio in a Palette group, Sand first and marked default', () => {
      renderGrid();

      const radios = within(screen.getByRole('group', { name: 'Palette' })).getAllByRole('radio');
      expect(radios).toHaveLength(PALETTES.length);
      expect(radios[0]).toHaveAccessibleName(/^Sand/);
      expect(radios[0]).toHaveAccessibleName(/Default/);
      expect(radios[0]).toBeChecked();
    });

    it('groups palettes by the modes they have', () => {
      renderGrid();

      expect(screen.getByRole('heading', { name: 'Light and dark' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Dark only' })).toBeInTheDocument();
    });

    it('says a one-mode palette pins its mode', () => {
      renderGrid();

      expect(screen.getByRole('radio', { name: /^Vesper/ })).toHaveAccessibleName(/Dark only/);
    });
  });

  describe('User Interactions', () => {
    it('picks a palette by clicking its card', async () => {
      const onChange = vi.fn();
      const { user } = render(<ThemeGrid palette="sand" onChange={onChange} />);

      await user.click(screen.getByRole('radio', { name: /^Vesper/ }));

      expect(onChange).toHaveBeenCalledWith('vesper');
    });

    it('filters by name as you type and says how many match', async () => {
      const { user } = render(<ThemeGrid palette="sand" onChange={vi.fn()} />);

      await user.type(screen.getByRole('searchbox', { name: 'Search palettes' }), 'ayu');

      const radios = screen.getAllByRole('radio');
      expect(radios).toHaveLength(2);
      radios.forEach((radio) => {
        expect(radio).toHaveAccessibleName(/^Ayu/);
      });
      expect(screen.getByRole('status')).toHaveTextContent('2 palettes');
    });

    it('says when nothing matches', async () => {
      const { user } = render(<ThemeGrid palette="sand" onChange={vi.fn()} />);

      await user.type(screen.getByRole('searchbox', { name: 'Search palettes' }), 'zzzz');

      expect(screen.queryAllByRole('radio')).toHaveLength(0);
      expect(screen.getByRole('status')).toHaveTextContent('No palette matches');
    });
  });
});
