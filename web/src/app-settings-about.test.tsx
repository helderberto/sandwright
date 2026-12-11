import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { CSRF_META } from '@/lib/run-actions';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const REPO = '/Users/me/code/corpore';

const ANSWERS: Readonly<Record<string, unknown>> = {
  '/api/health': { ok: true, version: '0.24.0', installed: '0.25.0', outdated: true },
  '/api/machine': { maxAgents: 4, defaults: { model: 'claude-opus-5-5' }, watches: [] },
  '/api/projects': {
    projects: [
      { repo: REPO, readyIssuesUrl: null, defaults: { parallel: 3, budgetMs: 7_200_000 } },
    ],
  },
};

const serve = () => {
  const fetch = vi.fn(async (url: string) => Response.json(ANSWERS[url] ?? {}));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

const about = () => within(screen.getByRole('region', { name: 'About' }));

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.mocked(useRuns).mockReturnValue({
    runs: [makeRun({ repo: REPO })],
    connection: 'live',
    receivedAt: null,
  });
  window.localStorage.clear();
  window.history.replaceState(null, '', '/settings?section=about');
});

afterEach(() => {
  document.head.querySelector(`meta[name="${CSRF_META}"]`)?.remove();
});

describe('about settings', () => {
  describe('Rendering', () => {
    it('shows the running and installed versions', async () => {
      serve();
      render(<App />);

      expect(await about().findByText('v0.24.0')).toBeInTheDocument();
      expect(about().getByText('v0.25.0')).toBeInTheDocument();
    });

    it('shows the agent cap and the defaults read-only, with the command to change each', async () => {
      serve();
      render(<App />);

      expect(await about().findByText('4 agents')).toBeInTheDocument();
      expect(about().getByText('claude-opus-5-5')).toBeInTheDocument();
      expect(await about().findByText('2h 00m')).toBeInTheDocument();
      expect(about().getByText('$EDITOR ~/.config/sandwright/config.json')).toBeInTheDocument();
      expect(about().getByText(`$EDITOR ${REPO}/.sandwright/config.json`)).toBeInTheDocument();
      expect(about().queryByRole('textbox')).not.toBeInTheDocument();
      expect(about().queryByRole('switch')).not.toBeInTheDocument();
    });

    it('says this page is another device, read-only, without the write token', () => {
      serve();
      render(<App />);

      expect(about().getByText('Another device, read-only')).toBeInTheDocument();
    });

    it('says this page is this machine with the write token', () => {
      serve();
      const meta = document.createElement('meta');
      meta.name = CSRF_META;
      meta.content = 'token';
      document.head.append(meta);
      render(<App />);

      expect(about().getByText('This machine')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('sends only GET requests while you change settings', async () => {
      const fetch = serve();
      const { user } = render(<App />);
      await about().findByText('4 agents');

      await user.click(screen.getByRole('tab', { name: 'Appearance' }));
      await user.click(
        within(screen.getByRole('group', { name: 'Density' })).getByRole('radio', {
          name: 'Compact',
        }),
      );
      await user.click(screen.getByRole('radio', { name: 'Dark' }));
      await user.click(screen.getByRole('tab', { name: 'Notifications' }));
      await user.click(screen.getByRole('switch', { name: 'Live updates' }));

      expect(fetch).toHaveBeenCalled();
      fetch.mock.calls.forEach((call: readonly unknown[]) => {
        const init = call[1] as RequestInit | undefined;
        expect(init?.method ?? 'GET').toBe('GET');
      });
    });
  });

  describe('Edge Cases', () => {
    it('says when no agent cap is set', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) =>
          Response.json(url === '/api/machine' ? { maxAgents: null, watches: [] } : {}),
        ),
      );
      render(<App />);

      expect(await about().findByText('No cap')).toBeInTheDocument();
    });
  });
});
