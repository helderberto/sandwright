import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const CORPORE = '/Users/me/code/corpore';
const WEB = '/Users/me/code/web';

const RUNS: readonly RunRecord[] = [
  makeRun({ id: 'c1', repo: CORPORE, name: 'login.md', status: 'running', finishedAt: null }),
  makeRun({ id: 'c2', repo: CORPORE, name: 'search.md', status: 'done' }),
  makeRun({ id: 'c3', repo: CORPORE, name: 'export.md', status: 'done' }),
  makeRun({ id: 'c4', repo: CORPORE, name: 'billing.md', status: 'failed' }),
  makeRun({ id: 'w1', repo: WEB, name: 'login-page.md', status: 'done' }),
  makeRun({ id: 'w2', repo: WEB, name: 'footer.md', status: 'done' }),
  makeRun({ id: 'w3', repo: WEB, name: 'header.md', status: 'done' }),
];

const showRuns = (runs: readonly RunRecord[]) => {
  vi.mocked(useRuns).mockReturnValue({ runs, connection: 'live', receivedAt: null });
};

const tab = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });

const summary = () => within(screen.getByRole('region', { name: 'Summary' }));

const shownRuns = () =>
  [
    'login.md',
    'search.md',
    'export.md',
    'billing.md',
    'login-page.md',
    'footer.md',
    'header.md',
  ].filter((name) => screen.queryByText(name) !== null);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-01-10T20:00:00.000Z') });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  window.history.replaceState(null, '', '/');
  showRuns(RUNS);
});

describe('project filter', () => {
  describe('Rendering', () => {
    it('offers All projects and each repo by folder name', () => {
      render(<App />);
      const select = screen.getByRole('combobox', { name: 'Project' });
      expect(select).toHaveValue('');
      expect(
        within(select)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['All projects', 'corpore', 'web']);
    });

    it('is hidden with a single repo', () => {
      showRuns(RUNS.filter((run) => run.repo === CORPORE));
      render(<App />);
      expect(screen.queryByRole('combobox', { name: 'Project' })).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('filters runs, summary counts and tab counts', async () => {
      window.history.replaceState(null, '', '/?window=all');
      const { user } = render(<App />);
      await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'corpore');

      expect(shownRuns()).toEqual(['login.md', 'search.md', 'export.md', 'billing.md']);
      expect(summary().getByText('4')).toBeInTheDocument();
      expect(summary().queryByText('5')).not.toBeInTheDocument();
      expect(tab('All')).toHaveTextContent('All4');
      expect(tab('Running')).toHaveTextContent('Running1');
      expect(tab('Finished')).toHaveTextContent('Finished3');
      expect(tab('Needs attention')).toHaveTextContent(/1$/);
    });

    it('combines with a status tab and the search', async () => {
      const { user } = render(<App />);
      await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'corpore');
      await user.click(tab('Finished'));
      expect(shownRuns()).toEqual(['search.md', 'export.md', 'billing.md']);

      await user.type(screen.getByRole('searchbox', { name: 'Search runs' }), 'export');
      expect(shownRuns()).toEqual(['export.md']);
    });

    it('keeps the choice in the URL', async () => {
      const { user } = render(<App />);
      const select = screen.getByRole('combobox', { name: 'Project' });
      await user.selectOptions(select, 'web');
      expect(new URLSearchParams(window.location.search).get('project')).toBe(WEB);

      await user.selectOptions(select, 'All projects');
      expect(window.location.search).toBe('');
    });

    it('is reachable from the keyboard', async () => {
      const { user } = render(<App />);
      await user.click(screen.getByRole('searchbox', { name: 'Search runs' }));
      await user.tab({ shift: true });
      expect(screen.getByRole('combobox', { name: 'Origin' })).toHaveFocus();
      await user.tab({ shift: true });
      expect(screen.getByRole('combobox', { name: 'Project' })).toHaveFocus();
    });
  });

  describe('Edge Cases', () => {
    it('is restored from the URL', () => {
      window.history.replaceState(null, '', `/?project=${encodeURIComponent(WEB)}`);
      render(<App />);
      expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue(WEB);
      expect(shownRuns()).toEqual(['login-page.md', 'footer.md', 'header.md']);
    });
  });
});

describe('needs attention', () => {
  it('groups runs that failed the same way', async () => {
    const failed = (id: string, error: string) =>
      makeRun({ id, name: `${id}.md`, status: 'failed', error, allowedActions: ['retry'] });
    showRuns([
      failed('a', 'Check failed: 3 tests failed'),
      failed('b', 'Check failed: 5 tests failed'),
    ]);
    const { user } = render(<App />);

    await user.click(tab('Needs attention'));

    expect(screen.getByRole('region', { name: '2 runs, same cause' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy all 2 commands' })).toBeInTheDocument();
  });
});
