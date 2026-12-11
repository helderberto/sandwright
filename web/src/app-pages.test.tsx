import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { PAGE_SIZE_KEY } from '@/lib/page-runs';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const at = (minute: number): string =>
  new Date(Date.UTC(2026, 0, 10, 10) + minute * 60_000).toISOString();

const finishedRuns = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    makeRun({
      id: `d${index}`,
      batchId: 'batch-1',
      name: `task-${index}.md`,
      status: 'done',
      queuedAt: at(index),
    }),
  );

const RUNNING = makeRun({
  id: 'r1',
  batchId: 'batch-0',
  name: 'oldest-running.md',
  status: 'running',
  queuedAt: at(-60),
});

const showFinished = (count: number) => {
  vi.mocked(useRuns).mockReturnValue({
    runs: [RUNNING, ...finishedRuns(count)],
    connection: 'live',
    receivedAt: null,
  });
};

const rows = () => within(screen.getByRole('tabpanel')).getAllByRole('listitem');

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
  showFinished(101);
});

afterEach(() => {
  window.localStorage.clear();
});

describe('run pages', () => {
  describe('Rendering', () => {
    it('shows 50 finished runs at first, and every running one', () => {
      render(<App />);

      expect(rows()).toHaveLength(51);
      expect(screen.getByText('oldest-running.md')).toBeInTheDocument();
      expect(screen.getByText('task-100.md')).toBeInTheDocument();
      expect(screen.queryByText('task-50.md')).not.toBeInTheDocument();
    });

    it('still counts every run in the tabs', () => {
      render(<App />);

      expect(screen.getByRole('tab', { name: /All/ })).toHaveTextContent('102');
    });

    it('starts from the stored page size', () => {
      window.localStorage.setItem(PAGE_SIZE_KEY, '100');
      render(<App />);

      expect(rows()).toHaveLength(101);
    });
  });

  describe('User Interactions', () => {
    it('shows 50 more with Show more', async () => {
      const { user } = render(<App />);

      await user.click(screen.getByRole('button', { name: /Show more/ }));

      expect(rows()).toHaveLength(101);
      expect(screen.getByRole('button', { name: /Show more/ })).toBeInTheDocument();
    });

    it('drops Show more once none are hidden', async () => {
      showFinished(51);
      const { user } = render(<App />);

      await user.click(screen.getByRole('button', { name: /Show more/ }));

      expect(rows()).toHaveLength(52);
      expect(screen.queryByRole('button', { name: /Show more/ })).not.toBeInTheDocument();
    });

    it('picks runs per page in the settings, and keeps the choice', async () => {
      showFinished(51);
      const { user } = render(<App />);

      await user.click(screen.getByRole('button', { name: /Appearance/ }));
      const group = screen.getByRole('group', { name: 'Runs per page' });
      expect(
        within(group)
          .getAllByRole('menuitemradio')
          .map((item) => item.textContent),
      ).toEqual(['50', '100', '200', '500']);
      await user.click(within(group).getByRole('menuitemradio', { name: '200' }));

      expect(rows()).toHaveLength(52);
      expect(window.localStorage.getItem(PAGE_SIZE_KEY)).toBe('200');
    });

    it('finds a run beyond the first page with search', async () => {
      const { user } = render(<App />);

      await user.type(screen.getByRole('searchbox', { name: 'Search runs' }), 'task-3.md');

      expect(screen.getByText('task-3.md')).toBeInTheDocument();
    });
  });
});
