import { render, screen } from '@/test-support/render';

import { SummaryWindowPicker } from './summary-window-picker';

describe('SummaryWindowPicker', () => {
  describe('Rendering', () => {
    it('offers each window and marks the picked one', () => {
      render(<SummaryWindowPicker value="7d" onChange={vi.fn()} />);

      expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
        '1h',
        '24h',
        '7d',
        'All',
      ]);
      expect(screen.getByRole('button', { name: '7d' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: '24h' })).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('User Interactions', () => {
    it('reports the picked window', async () => {
      const onChange = vi.fn();
      const { user } = render(<SummaryWindowPicker value="24h" onChange={onChange} />);
      await user.click(screen.getByRole('button', { name: 'All' }));

      expect(onChange).toHaveBeenCalledWith('all');
    });
  });
});
