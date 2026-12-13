import { shortRunId } from '#/shared';

import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, waitFor, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const RUNNING = makeRun({ id: 'a', name: 'login.md', status: 'running', finishedAt: null });
const OTHER = makeRun({ id: 'b', name: 'other.md', status: 'running', finishedAt: null });

const showRuns = (runs: readonly RunRecord[]) => {
  vi.mocked(useRuns).mockReturnValue({ runs, connection: 'live', receivedAt: null });
};

const notifications = () => within(screen.getByRole('region', { name: 'Notifications' }));

const stubNotification = () => {
  const shown = vi.fn();
  const requestPermission = vi.fn(async (): Promise<NotificationPermission> => {
    FakeNotification.permission = 'granted';
    return 'granted';
  });
  class FakeNotification {
    static permission: NotificationPermission = 'default';
    static requestPermission = requestPermission;
    constructor(title: string) {
      shown(title);
    }
    addEventListener() {
      return undefined;
    }
    close() {
      return undefined;
    }
  }
  vi.stubGlobal('Notification', FakeNotification);
  return { shown, requestPermission };
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  window.localStorage.clear();
  window.history.replaceState(null, '', '/settings?section=notifications');
  showRuns([RUNNING, OTHER]);
});

describe('notification settings', () => {
  describe('Rendering', () => {
    it('starts with every notification off, without asking for permission', () => {
      const { requestPermission } = stubNotification();
      render(<App />);

      expect(notifications().getByRole('switch', { name: /needs attention/ })).not.toBeChecked();
      expect(notifications().getByRole('switch', { name: /batch ends/ })).not.toBeChecked();
      expect(requestPermission).not.toHaveBeenCalled();
    });
  });

  describe('User Interactions', () => {
    it('asks for permission once, when the first one turns on', async () => {
      const { requestPermission } = stubNotification();
      const { user } = render(<App />);

      await user.click(notifications().getByRole('switch', { name: /needs attention/ }));
      await waitFor(() => {
        expect(notifications().getByRole('switch', { name: /needs attention/ })).toBeChecked();
      });
      await user.click(notifications().getByRole('switch', { name: /batch ends/ }));

      expect(notifications().getByRole('switch', { name: /batch ends/ })).toBeChecked();
      expect(requestPermission).toHaveBeenCalledTimes(1);
    });

    it('fires one notification for a run needing attention, not one per update', async () => {
      const { shown } = stubNotification();
      const { user, rerender } = render(<App />);
      await user.click(notifications().getByRole('switch', { name: /needs attention/ }));
      await waitFor(() => {
        expect(notifications().getByRole('switch', { name: /needs attention/ })).toBeChecked();
      });

      const failed = (commits: number) =>
        makeRun({ id: 'a', name: 'login.md', status: 'failed', error: 'Boom', commits });
      showRuns([failed(3), OTHER]);
      rerender(<App />);
      showRuns([failed(4), OTHER]);
      rerender(<App />);
      showRuns([failed(5), OTHER]);
      rerender(<App />);

      await waitFor(
        () => {
          expect(shown).toHaveBeenCalledTimes(1);
        },
        { timeout: 3000 },
      );
      expect(shown).toHaveBeenCalledWith(`login.md failed · ${shortRunId('a')}`);
    });

    it('fires the batch summary when runs of a batch need attention together', async () => {
      const { shown } = stubNotification();
      const { user, rerender } = render(<App />);
      await user.click(notifications().getByRole('switch', { name: /needs attention/ }));
      await waitFor(() => {
        expect(notifications().getByRole('switch', { name: /needs attention/ })).toBeChecked();
      });

      showRuns([
        makeRun({ id: 'a', name: 'login.md', status: 'failed', error: 'Boom' }),
        makeRun({ id: 'b', name: 'other.md', status: 'failed', error: 'Boom' }),
      ]);
      rerender(<App />);

      await waitFor(
        () => {
          expect(shown).toHaveBeenCalledTimes(1);
        },
        { timeout: 3000 },
      );
      expect(shown).toHaveBeenCalledWith('Batch batch-1 finished');
    });

    it('fires one grouped notification when runs of different batches need you together', async () => {
      const { shown } = stubNotification();
      const { user, rerender } = render(<App />);
      await user.click(notifications().getByRole('switch', { name: /needs attention/ }));
      await waitFor(() => {
        expect(notifications().getByRole('switch', { name: /needs attention/ })).toBeChecked();
      });

      showRuns([
        makeRun({ id: 'a', name: 'login.md', status: 'failed', error: 'Boom' }),
        makeRun({ id: 'b', batchId: 'batch-2', name: 'other.md', status: 'failed', error: 'Boom' }),
      ]);
      rerender(<App />);

      await waitFor(
        () => {
          expect(shown).toHaveBeenCalledTimes(1);
        },
        { timeout: 3000 },
      );
      expect(shown).toHaveBeenCalledWith('2 runs need you');
    });
  });

  describe('Edge Cases', () => {
    it('stays off when the browser refuses permission', async () => {
      const { requestPermission } = stubNotification();
      requestPermission.mockResolvedValue('denied');
      const { user } = render(<App />);

      await user.click(notifications().getByRole('switch', { name: /needs attention/ }));

      await waitFor(() => {
        expect(requestPermission).toHaveBeenCalled();
      });
      expect(notifications().getByRole('switch', { name: /needs attention/ })).not.toBeChecked();
    });
  });
});
