import { render, screen } from '@/test-support/testing-library';

import { PhoneTabBar } from './phone-tab-bar';

const counts = { attention: 3, running: 1, all: 9 };

describe('PhoneTabBar', () => {
  describe('Rendering', () => {
    it('marks the current view and counts each', () => {
      render(<PhoneTabBar tab="running" counts={counts} onTab={vi.fn()} />);

      expect(screen.getByRole('button', { name: 'Running 1' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(screen.getByRole('button', { name: 'Needs you 3' })).not.toHaveAttribute(
        'aria-current',
      );
    });
  });

  describe('User Interactions', () => {
    it('picks a view', async () => {
      const onTab = vi.fn();
      const { user } = render(<PhoneTabBar tab="running" counts={counts} onTab={onTab} />);

      await user.click(screen.getByRole('button', { name: 'All 9' }));

      expect(onTab).toHaveBeenCalledWith('all');
    });
  });
});
