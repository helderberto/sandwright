import { act } from '@testing-library/react';

import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const running = makeRun({ id: 'r1', name: 'billing.md', status: 'running', finishedAt: null });
const failed = makeRun({ id: 'r1', name: 'billing.md', status: 'failed', error: 'checks failed' });

const showRuns = (runs: readonly RunRecord[]) => {
  vi.mocked(useRuns).mockReturnValue({ runs, connection: 'live', receivedAt: null });
};

const announcer = () => screen.getByRole('status', { name: 'Announcements' });

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['Date', 'setTimeout', 'clearTimeout'],
    now: Date.parse('2026-01-10T20:00:00.000Z'),
  });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  window.history.replaceState(null, '', '/');
  showRuns([running]);
});

describe('live region', () => {
  describe('Rendering', () => {
    it('gives no run row a live region of its own', () => {
      showRuns([failed, makeRun({ id: 'r2', name: 'search.md', status: 'done' })]);
      render(<App />);

      screen.getAllByRole('listitem').forEach((row) => {
        expect(within(row).queryAllByRole('status')).toEqual([]);
      });
    });

    it('names every form field', () => {
      render(<App />);

      const fields = [...screen.getAllByRole('combobox'), ...screen.getAllByRole('searchbox')];
      expect(fields.length).toBeGreaterThan(0);
      fields.forEach((field) => {
        expect(field.id || field.getAttribute('name')).toBeTruthy();
      });
    });
  });

  describe('Edge Cases', () => {
    it('announces a run that needs attention once', () => {
      const { rerender } = render(<App />);
      expect(announcer()).toHaveTextContent('');

      showRuns([failed]);
      rerender(<App />);
      expect(announcer()).toHaveTextContent('billing.md failed');

      act(() => {
        vi.advanceTimersByTime(5000);
      });
      showRuns([{ ...failed }]);
      rerender(<App />);
      expect(announcer()).toHaveTextContent('');
    });
  });
});
