import { App } from '@/app';
import { WINDOW_KEY } from '@/hooks/use-summary-window';
import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const CORPORE = '/Users/me/code/corpore';
const WEB = '/Users/me/code/web';
const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };

const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();

const RUNS: readonly RunRecord[] = [
  makeRun({ id: 'c1', repo: CORPORE, status: 'done', batch: MERGE, startedAt: hoursAgo(2) }),
  makeRun({ id: 'c2', repo: CORPORE, status: 'done', startedAt: hoursAgo(3) }),
  makeRun({ id: 'c3', repo: CORPORE, status: 'done', startedAt: hoursAgo(72) }),
  makeRun({
    id: 'c4',
    repo: CORPORE,
    status: 'running',
    startedAt: hoursAgo(30),
    finishedAt: null,
  }),
  makeRun({ id: 'w1', repo: WEB, status: 'done', batch: MERGE, startedAt: hoursAgo(0.5) }),
  makeRun({ id: 'w2', repo: WEB, status: 'failed', startedAt: hoursAgo(100) }),
];

const visit = (query: string) => {
  window.history.replaceState(null, '', `/${query}`);
};

const cell = (name: string) =>
  within(screen.getByRole('region', { name: 'Summary' })).getByRole('group', { name });

const count = (name: string) => within(cell(name)).getByText(/^\d+$/).textContent;

const picker = (name: string) =>
  within(screen.getByRole('group', { name: 'Summary window' })).getByRole('button', { name });

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => undefined)),
  );
  window.localStorage.clear();
  visit('');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('summary window', () => {
  describe('Rendering', () => {
    it('sits inside the summary it filters', () => {
      render(<App />);

      expect(
        within(screen.getByRole('region', { name: 'Summary' })).getByRole('group', {
          name: 'Summary window',
        }),
      ).toBeInTheDocument();
    });

    it('counts the last 24 hours by default, with the landed rate', () => {
      render(<App />);

      expect(picker('24h')).toHaveAttribute('aria-pressed', 'true');
      expect(count('Runs started')).toBe('3');
      expect(count('Needs attention')).toBe('0');
      expect(count('Running')).toBe('1');
      expect(cell('Landed')).toHaveTextContent('67%');
      expect(cell('Landed')).toHaveTextContent('2 merged of 3 finished');
    });

    it('restores the window from the URL', () => {
      visit('?window=all');
      render(<App />);

      expect(picker('All')).toHaveAttribute('aria-pressed', 'true');
      expect(count('Runs started')).toBe('6');
      expect(count('Needs attention')).toBe('1');
    });

    it('uses the stored window when the URL has none', () => {
      window.localStorage.setItem(WINDOW_KEY, '1h');
      render(<App />);

      expect(picker('1h')).toHaveAttribute('aria-pressed', 'true');
      expect(count('Runs started')).toBe('1');
    });
  });

  describe('User Interactions', () => {
    it('changes the counts and keeps the choice in the URL and settings', async () => {
      const { user } = render(<App />);
      await user.click(picker('7d'));

      expect(picker('7d')).toHaveAttribute('aria-pressed', 'true');
      expect(count('Runs started')).toBe('6');
      expect(count('Running')).toBe('1');
      expect(new URLSearchParams(window.location.search).get('window')).toBe('7d');
      expect(window.localStorage.getItem(WINDOW_KEY)).toBe('7d');
    });

    it('works with the project filter', async () => {
      const { user } = render(<App />);
      await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'web');
      await user.click(picker('All'));

      expect(count('Runs started')).toBe('2');
      expect(count('Needs attention')).toBe('1');
      expect(cell('Landed')).toHaveTextContent('50%');
      expect(count('Running')).toBe('0');
    });
  });

  describe('Edge Cases', () => {
    it('shows a dash when nothing finished in the window', async () => {
      const { user } = render(<App />);
      await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'corpore');
      await user.click(picker('1h'));

      expect(cell('Landed')).toHaveTextContent('–');
      expect(cell('Landed')).toHaveTextContent('0 merged of 0 finished');
    });
  });
});
