import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const FIRST = makeRun({ id: 'a', name: 'first.md', status: 'running', finishedAt: null });
const SECOND = makeRun({ id: 'b', name: 'second.md', batchId: 'batch-2' });

const showRuns = (runs: readonly RunRecord[]) => {
  vi.mocked(useRuns).mockReturnValue({ runs, connection: 'live', receivedAt: Date.now() });
};

const live = () => within(screen.getByRole('region', { name: 'Live updates' }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-01-10T20:00:00.000Z') });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  window.localStorage.clear();
  window.history.replaceState(null, '', '/settings?section=notifications');
  showRuns([FIRST]);
});

describe('live updates', () => {
  describe('Rendering', () => {
    it('shows the connection and when the last update came', () => {
      render(<App />);

      expect(live().getByText('Connected')).toBeInTheDocument();
      expect(live().getByText('Last update just now')).toBeInTheDocument();
    });

    it('says when the connection is down', () => {
      vi.mocked(useRuns).mockReturnValue({
        runs: [FIRST],
        connection: 'reconnecting',
        receivedAt: null,
      });
      render(<App />);

      expect(live().getByText('Reconnecting')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('keeps the list still while paused, counts the changes, and Resume applies them', async () => {
      const { user, rerender } = render(<App />);
      await user.click(live().getByRole('switch', { name: 'Live updates' }));

      showRuns([FIRST, SECOND]);
      rerender(<App />);
      showRuns([{ ...FIRST, status: 'done' }, SECOND]);
      rerender(<App />);
      expect(live().getByText('Paused, 2 changes waiting')).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Back to runs' }));
      expect(screen.getByText('first.md')).toBeInTheDocument();
      expect(screen.queryByText('second.md')).not.toBeInTheDocument();
      expect(screen.getByText('Paused, 2 changes waiting')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Resume' }));
      expect(screen.getByText('second.md')).toBeInTheDocument();
      expect(screen.queryByText(/changes? waiting/)).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('says no changes wait until one arrives', async () => {
      const { user } = render(<App />);
      await user.click(live().getByRole('switch', { name: 'Live updates' }));

      expect(live().getByText('Paused, 0 changes waiting')).toBeInTheDocument();
    });
  });
});
