import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { NO_MACHINE as MACHINE } from '@/lib/api';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const stored = {
  at: '2026-01-10T08:00:00.000Z',
  report: {
    needsYou: ['#7 Search: blocked'],
    merged: [],
    reverted: [],
    flaky: [],
    costUsd: null,
    firstTry: { merged: 0, firstTry: 0 },
  },
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url === '/api/reports') {
        return Response.json({ reports: [stored] });
      }
      if (url === '/api/machine') {
        return Response.json({ ...MACHINE, reportAt: '08:00' });
      }
      throw new TypeError('Failed to fetch');
    }),
  );
  vi.mocked(useRuns).mockReturnValue({
    runs: [makeRun()],
    connection: 'live',
    receivedAt: null,
  });
  window.localStorage.clear();
});

describe('report page', () => {
  it('opens at /report with the latest report', async () => {
    window.history.replaceState(null, '', '/report');
    render(<App />);

    expect(await screen.findByText('#7 Search: blocked')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Morning report' })).toBeInTheDocument();
  });

  it('opens from the header', async () => {
    window.history.replaceState(null, '', '/');
    const { user } = render(<App />);

    await user.click(await screen.findByRole('link', { name: 'Morning report' }));

    expect(window.location.pathname).toBe('/report');
    expect(await screen.findByText('#7 Search: blocked')).toBeInTheDocument();
  });

  it('has no header link when no report is scheduled', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/machine' ? Response.json(MACHINE) : Promise.reject(new TypeError('offline')),
      ),
    );
    window.history.replaceState(null, '', '/');
    render(<App />);

    expect(await screen.findByRole('link', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Morning report' })).toBeNull();
  });
});
