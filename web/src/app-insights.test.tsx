import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const pass = {
  number: 1,
  reason: 'first',
  prompt: 'x',
  startedAt: '2026-01-10T10:00:00.000Z',
  endedAt: '2026-01-10T10:30:00.000Z',
  costUsd: 2,
} as const;
const batch = { merge: true } as never;
const startedAt = '2026-01-09T10:00:00.000Z';

const RUNS = [
  makeRun({
    id: 'merged-1',
    name: 'first-try.md',
    repo: '/work/alpha',
    status: 'done',
    startedAt,
    batch,
    agent: 'agent-a',
    model: 'model-1',
    passes: [pass],
  }),
  makeRun({
    id: 'merged-2',
    name: 'sent-back.md',
    repo: '/work/alpha',
    status: 'done',
    startedAt,
    batch,
    agent: 'agent-a',
    model: 'model-1',
    passes: [pass, { ...pass, number: 2, reason: 'check-failed' }],
  }),
  makeRun({
    id: 'failed-1',
    name: 'gave-up.md',
    repo: '/work/beta',
    status: 'failed',
    startedAt,
    agent: 'agent-b',
    model: 'model-2',
    passes: [pass],
  }),
];

const showRuns = (runs: typeof RUNS | null) => {
  vi.mocked(useRuns).mockReturnValue({
    runs,
    connection: runs === null ? 'connecting' : 'live',
    receivedAt: null,
  });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-01-10T20:00:00.000Z') });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  window.history.replaceState(null, '', '/insights');
  showRuns(RUNS);
});

const tile = (name: string) =>
  within(screen.getByRole('region', { name: 'Totals' })).getByRole('link', {
    name: new RegExp(`^${name}`),
  });

describe('insights page', () => {
  it('shows the four numbers as tiles', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Insights' })).toBeInTheDocument();
    expect(tile('Merged')).toHaveTextContent('67%');
    expect(tile('Merged')).toHaveTextContent('2 of 3 runs');
    expect(tile('Cost per merged PR')).toHaveTextContent('$4.00');
    expect(tile('Rework passes')).toHaveTextContent('1');
    expect(tile('First try')).toHaveTextContent('50%');
  });

  it('shows a row per agent and model', async () => {
    render(<App />);

    const table = await screen.findByRole('table', { name: 'By agent and model' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent('agent-a');
    expect(rows[1]).toHaveTextContent('model-1');
    expect(rows[1]).toHaveTextContent('100%');
    expect(rows[2]).toHaveTextContent('agent-b');
    expect(rows[2]).toHaveTextContent('0%');
  });

  it('filters by project', async () => {
    const { user } = render(<App />);

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Project' }), 'beta');

    expect(window.location.search).toBe('?project=%2Fwork%2Fbeta');
    expect(tile('Merged')).toHaveTextContent('0%');
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);
  });

  it('lists the runs behind a tile', async () => {
    const { user } = render(<App />);

    await screen.findByRole('heading', { level: 1, name: 'Insights' });
    await user.click(tile('First try'));

    const list = screen.getByRole('region', { name: /Runs behind/ });
    expect(within(list).getByRole('link', { name: /first-try\.md/ })).toHaveAttribute(
      'href',
      '/runs/merged-1',
    );
    expect(within(list).queryByText(/sent-back\.md/)).toBeNull();
  });

  it('lists the runs behind a number in the table', async () => {
    const { user } = render(<App />);

    const table = await screen.findByRole('table');
    await user.click(
      within(table).getByRole('link', { name: /Rework passes for agent-a model-1/ }),
    );

    const list = screen.getByRole('region', { name: /Runs behind/ });
    expect(within(list).getAllByRole('link', { name: /\.md/ })).toHaveLength(1);
    expect(within(list).getByRole('link', { name: /sent-back\.md/ })).toBeInTheDocument();
  });

  it('holds the page shape while runs load', () => {
    showRuns(null);
    render(<App />);

    expect(screen.getByRole('status', { name: 'Loading insights' })).toBeInTheDocument();
  });

  it('says so when no run finished this week', async () => {
    showRuns([]);
    render(<App />);

    expect(await screen.findByText('No finished runs in the last 7 days')).toBeInTheDocument();
  });

  it('opens from the header', async () => {
    window.history.replaceState(null, '', '/');
    const { user } = render(<App />);

    await user.click(await screen.findByRole('link', { name: 'Insights' }));

    expect(window.location.pathname).toBe('/insights');
  });
});
