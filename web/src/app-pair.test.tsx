import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  window.history.replaceState(null, '', '/');
});

describe('pairing screen', () => {
  describe('Rendering', () => {
    it('shows Pair this device to a device with no session', () => {
      vi.mocked(useRuns).mockReturnValue({
        runs: null,
        connection: 'unauthorized',
        receivedAt: null,
      });

      render(<App />);

      expect(screen.getByRole('heading', { name: 'Pair this device' })).toBeInTheDocument();
      expect(screen.queryByRole('tab', { name: /All/ })).not.toBeInTheDocument();
    });

    it('shows it once a session expires or is revoked, even with runs on screen', () => {
      vi.mocked(useRuns).mockReturnValue({
        runs: [makeRun({})],
        connection: 'unauthorized',
        receivedAt: null,
      });

      render(<App />);

      expect(screen.getByRole('heading', { name: 'Pair this device' })).toBeInTheDocument();
    });

    it('shows the runs to a paired device', () => {
      vi.mocked(useRuns).mockReturnValue({ runs: [], connection: 'live', receivedAt: null });

      render(<App />);

      expect(screen.queryByRole('heading', { name: 'Pair this device' })).not.toBeInTheDocument();
    });
  });
});
