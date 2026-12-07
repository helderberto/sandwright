import { triageRuns } from '#/shared';

import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const SORT = { number: 650, title: 'Sort' };
const LOGIN = { number: 42, title: 'Login' };

// Triaged as the server does, with the shared rule.
const triaged = (runs: readonly RunRecord[]): readonly RunRecord[] => {
  const triage = triageRuns({ runs });
  return runs.map((run) => ({ ...run, triage: triage.get(run.id) ?? run.triage }));
};

const RUNS = triaged([
  makeRun({ id: 's3', issue: SORT, status: 'failed', queuedAt: '2026-01-10T19:05:00.000Z' }),
  makeRun({ id: 's2', issue: SORT, status: 'stopped', queuedAt: '2026-01-10T19:00:00.000Z' }),
  makeRun({ id: 's1', issue: SORT, status: 'failed', queuedAt: '2026-01-10T14:55:00.000Z' }),
  makeRun({ id: 'l2', issue: LOGIN, status: 'done', queuedAt: '2026-01-10T12:00:00.000Z' }),
  makeRun({ id: 'l1', issue: LOGIN, status: 'stopped', queuedAt: '2026-01-10T10:00:00.000Z' }),
]);

const tab = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });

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
  window.history.replaceState(null, '', '/');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('needs attention, one entry per task', () => {
  describe('Rendering', () => {
    it('counts each task once in the tab, the summary and the title', () => {
      window.history.replaceState(null, '', '/?window=all');
      render(<App />);

      expect(tab('Attention')).toHaveTextContent('1');
      const summary = within(screen.getByRole('region', { name: 'Summary' }));
      expect(summary.getByText('1 failed')).toBeInTheDocument();
      expect(document.title).toBe('(1) sandwright');
    });
  });

  describe('User Interactions', () => {
    it('lists only the latest try, with how many came before', async () => {
      const { user } = render(<App />);
      await user.click(tab('Attention'));

      expect(screen.getAllByRole('button', { name: '#650 Sort' })).toHaveLength(1);
      expect(screen.getByText('2 earlier tries')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '#42 Login' })).not.toBeInTheDocument();
    });

    it('shows a superseded run in All with its mark', async () => {
      const { user } = render(<App />);
      await user.click(tab('All'));

      expect(screen.getAllByRole('button', { name: '#42 Login' })).toHaveLength(2);
      expect(screen.getAllByText('Superseded').length).toBeGreaterThan(0);
    });

    it('lists the earlier tries in the drawer, and opens one', async () => {
      const { user } = render(<App />);
      await user.click(tab('Attention'));
      await user.click(screen.getByRole('button', { name: '#650 Sort' }));

      const drawer = within(screen.getByRole('dialog'));
      await user.click(drawer.getByRole('button', { name: /^Open s1: Failed/ }));

      expect(new URLSearchParams(window.location.search).get('run')).toBe('s1');
    });
  });
});
