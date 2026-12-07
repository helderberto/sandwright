import { shortRunId } from '#/shared';

import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '@/test-support/make-run';
import { render, screen, waitFor, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const CORPORE = '/Users/me/code/corpore';
const WEB = '/Users/me/code/web';

const RUNS = [
  makeRun({ id: 'c1', repo: CORPORE, name: 'login.md', status: 'done' }),
  makeRun({ id: 'c2', repo: CORPORE, name: 'billing.md', status: 'failed' }),
  makeRun({ id: 'c3', repo: CORPORE, name: 'login-retry.md', status: 'failed' }),
  makeRun({ id: 'w1', repo: WEB, name: 'login-page.md', status: 'failed' }),
];

const visit = (query: string) => {
  window.history.replaceState(null, '', `/${query}`);
};

const params = () => new URLSearchParams(window.location.search);

const drawer = () => screen.queryByRole('dialog');

// happy-dom has no scrollTo, which the drawer's log calls to follow its end.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-01-10T20:00:00.000Z') });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => undefined)),
  );
  visit('');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('view in the URL', () => {
  describe('Rendering', () => {
    // The open drawer is modal, so the page behind it is hidden from the accessibility tree.
    it('restores the project, tab, search and open run', () => {
      visit(`?project=${encodeURIComponent(CORPORE)}&tab=attention&q=login&run=c3`);
      render(<App />);

      expect(screen.getByRole('combobox', { name: 'Project', hidden: true })).toHaveValue(CORPORE);
      expect(screen.getByRole('tab', { name: /Needs attention/, hidden: true })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByRole('searchbox', { name: 'Search runs', hidden: true })).toHaveValue(
        'login',
      );
      expect(within(screen.getByRole('dialog')).getByText('login-retry.md')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('writes the tab, search and open run', async () => {
      const { user } = render(<App />);
      await user.click(screen.getByRole('tab', { name: /Needs attention/ }));
      await user.type(screen.getByRole('searchbox', { name: 'Search runs' }), 'billing');
      await user.click(screen.getByText('billing.md'));

      expect(params().get('tab')).toBe('attention');
      expect(params().get('q')).toBe('billing');
      expect(params().get('run')).toBe('c2');
    });

    it('finds a run by a prefix of its short id', async () => {
      const { user } = render(<App />);
      await user.type(
        screen.getByRole('searchbox', { name: 'Search runs' }),
        shortRunId('c2').slice(0, 4),
      );

      expect(screen.getByText('billing.md')).toBeInTheDocument();
      expect(screen.queryByText('login.md')).not.toBeInTheDocument();
    });

    it('closes the drawer on Back', async () => {
      const { user } = render(<App />);
      await user.click(screen.getByText('billing.md'));
      expect(drawer()).toBeInTheDocument();

      window.history.back();

      await waitFor(() => {
        expect(drawer()).not.toBeInTheDocument();
      });
      expect(params().get('run')).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('names a project with no runs, with a link to all projects', async () => {
      visit('?project=%2Fcode%2Fgone');
      const { user } = render(<App />);

      expect(screen.getByRole('heading', { name: 'No runs in gone' })).toBeInTheDocument();
      await user.click(screen.getByRole('link', { name: 'All projects' }));

      expect(params().get('project')).toBeNull();
      expect(screen.getByText('login-page.md')).toBeInTheDocument();
    });
  });
});
