import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const serveHealth = (health: { readonly version: string; readonly installed: string }) => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockImplementation(async () =>
        Response.json({ ok: true, ...health, outdated: health.version !== health.installed }),
      ),
  );
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.mocked(useRuns).mockReturnValue({ runs: [], connection: 'live', receivedAt: null });
});

describe('dashboard version', () => {
  describe('Rendering', () => {
    it('shows the running version', async () => {
      serveHealth({ version: '0.12.0', installed: '0.12.0' });
      render(<App />);

      expect(await screen.findByText('sandwright v0.12.0')).toBeInTheDocument();
      expect(screen.queryByText(/restart the dashboard/)).not.toBeInTheDocument();
    });

    it('asks for a restart when a newer version is installed', async () => {
      serveHealth({ version: '0.12.0', installed: '0.13.0' });
      render(<App />);

      expect(
        await screen.findByText('v0.13.0 installed, restart the dashboard to use it.'),
      ).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('shows no version while the server does not answer', () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
      render(<App />);

      expect(screen.queryByText(/sandwright v/)).not.toBeInTheDocument();
    });
  });
});
