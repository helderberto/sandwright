import type { RunTab } from '@/lib/runs';
import { render, screen } from '@/test-support/testing-library';

import { TabBody } from './tab-body';

const renderTab = (tab: RunTab) =>
  render(
    <TabBody tab={tab} runs={[]} now={0} onOpen={vi.fn()} onResolve={null} onBulk={null}>
      <p>The run list</p>
    </TabBody>,
  );

describe('TabBody', () => {
  describe('Rendering', () => {
    it('shows the reviews, not the run list, on the Reviews tab', () => {
      renderTab('reviews');

      expect(screen.getByRole('region', { name: 'Reviews' })).toBeInTheDocument();
      expect(screen.queryByText('The run list')).toBeNull();
    });

    it.each(['all', 'running', 'finished', 'attention'] as const)(
      'shows the run list on the %s tab',
      (tab) => {
        renderTab(tab);

        expect(screen.getByText('The run list')).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Reviews' })).toBeNull();
      },
    );
  });
});
