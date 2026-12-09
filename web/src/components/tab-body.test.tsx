import type { RunTab } from '#/run-view';
import { render, screen } from '@/test-support/testing-library';

import { TabBody } from './tab-body';

const renderTab = (tab: RunTab) =>
  render(
    <TabBody
      tab={tab}
      runs={[]}
      now={0}
      onOpen={vi.fn()}
      onResolve={null}
      onBulk={null}
      onTriage={vi.fn()}
      onAct={null}
    >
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

  describe('Follow-ups', () => {
    const followUps = [
      {
        repo: '/a',
        number: 12,
        title: 'Check by hand: Sort (#670)',
        url: 'https://github.com/me/app/issues/12',
        runId: 'run-1',
        criteria: [{ text: 'Run it on a Mac', done: false }],
      },
    ];

    const renderWithFollowUps = (tab: RunTab) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json({ followUps })),
      );
      render(
        <TabBody
          tab={tab}
          runs={[]}
          now={0}
          onOpen={vi.fn()}
          onResolve={null}
          onBulk={null}
          onTriage={vi.fn()}
          onAct={null}
        >
          <p>The run list</p>
        </TabBody>,
      );
    };

    it('shows them on the attention tab', async () => {
      renderWithFollowUps('attention');

      expect(await screen.findByText('To check: Run it on a Mac')).toBeInTheDocument();
    });

    it('leaves them off the other tabs', () => {
      renderWithFollowUps('all');

      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('offers no Triage when nothing needs attention', () => {
      renderTab('attention');

      expect(screen.queryByRole('button', { name: 'Triage' })).toBeNull();
    });
  });
});
