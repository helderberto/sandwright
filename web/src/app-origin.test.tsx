import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const FIRST = 'sandwright-login-20260110-0900';

const RUNS = [
  makeRun({ id: FIRST, name: 'login.md', status: 'failed', origin: 'brief' }),
  makeRun({
    id: 'sandwright-login-20260110-1000',
    name: 'login-again.md',
    origin: 'retry',
    batch: { position: 1, size: 1, merge: false, budgetEndsAt: null, budget: null },
    lineage: { kind: 'retry', runId: FIRST },
  }),
  makeRun({ id: 'old', name: 'old.md', origin: null }),
];

const params = () => new URLSearchParams(window.location.search);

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

describe('run origin', () => {
  it('restores the origin filter from the URL', () => {
    window.history.replaceState(null, '', '/?origin=brief');
    render(<App />);

    expect(screen.getByRole('combobox', { name: 'Origin' })).toHaveValue('brief');
    expect(screen.getByText('login.md')).toBeInTheDocument();
    expect(screen.queryByText('login-again.md')).not.toBeInTheDocument();
  });

  it('filters the runs by origin, and writes it to the URL', async () => {
    const { user } = render(<App />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Origin' }), 'Retry');

    expect(params().get('origin')).toBe('retry');
    expect(screen.getByText('login-again.md')).toBeInTheDocument();
    expect(screen.queryByText('login.md')).not.toBeInTheDocument();
    expect(screen.queryByText('old.md')).not.toBeInTheDocument();
  });

  it('opens the run a retry came from, from the drawer', async () => {
    const { user } = render(<App />);
    await user.click(screen.getByText('login-again.md'));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: `Retries ${FIRST}` }),
    );

    expect(params().get('run')).toBe(FIRST);
    expect(within(screen.getByRole('dialog')).getByText('login.md')).toBeInTheDocument();
  });
});
