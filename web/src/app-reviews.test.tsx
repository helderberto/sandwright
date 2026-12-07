import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import type { RunReview } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const changes: RunReview = {
  round: 1,
  at: '2026-01-10T10:30:00.000Z',
  verdict: 'changes',
  findings: [{ file: 'src/login.ts', line: 8, problem: 'The session never expires' }],
};

const RUNS = [
  makeRun({ id: 'r1', name: 'theme.md', status: 'running', phase: 'reviewing' }),
  makeRun({
    id: 'r2',
    issue: { number: 41, title: 'Fix login' },
    status: 'incomplete',
    error: 'Review not passed',
    reviews: [changes, { ...changes, round: 2, at: '2026-01-10T10:50:00.000Z' }],
    allowedActions: ['continue', 'retry', 'discard', 'approve', 'resolve'],
  }),
  makeRun({ id: 'r3', name: 'unreviewed.md' }),
];

const OUTCOMES: Readonly<Record<string, object>> = {
  continue: { ok: true, message: 'Continuing r2.' },
  approve: { ok: true, message: 'Approved r2 anyway.' },
  discard: { ok: true, applied: false, commits: [], message: 'Would delete r2.' },
};

// The log and work stay loading: these tests are about the tab and the actions.
const answer = (url: string) => {
  const action = /^\/api\/runs\/r2\/(\w+)$/.exec(url)?.[1] ?? '';
  const outcome = OUTCOMES[action];
  return outcome === undefined
    ? new Promise<Response>(() => undefined)
    : Promise.resolve(Response.json(outcome));
};

const addToken = () => {
  const meta = document.createElement('meta');
  meta.name = 'sandwright-csrf';
  meta.content = TOKEN;
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
};

const visit = (query: string) => {
  window.history.replaceState(null, '', `/${query}`);
};

const posted = (action: string) =>
  vi.mocked(fetch).mock.calls.some(([url]) => url === `/api/runs/r2/${action}`);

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
    vi.fn((url: string) => answer(url)),
  );
  visit('');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('the Reviews tab', () => {
  describe('Rendering', () => {
    it('counts the reviews in progress', () => {
      render(<App />);

      expect(screen.getByRole('tab', { name: /^Reviews\s*1$/ })).toBeInTheDocument();
    });

    it('lists one row per reviewed run', () => {
      visit('?tab=reviews');
      render(<App />);

      const table = within(screen.getByRole('table'));
      expect(table.getAllByRole('row')).toHaveLength(3);
      expect(table.getByRole('button', { name: 'theme.md' })).toBeInTheDocument();
      expect(table.getByRole('button', { name: '#41 Fix login' })).toBeInTheDocument();
    });

    it('shows a review that did not pass in Needs attention too', () => {
      visit('?tab=attention');
      render(<App />);

      expect(screen.getAllByText('#41 Fix login').length).toBeGreaterThan(0);
    });
  });

  describe('User Interactions', () => {
    it("opens a review's drawer, with its findings and every round", async () => {
      visit('?tab=reviews');
      const { user } = render(<App />);

      await user.click(screen.getByRole('button', { name: '#41 Fix login' }));

      const drawer = within(await screen.findByRole('dialog'));
      expect(drawer.getAllByRole('list', { name: 'src/login.ts' })).toHaveLength(2);
      expect(drawer.getByRole('listitem', { name: 'Round 1' })).toBeInTheDocument();
      expect(drawer.getByRole('listitem', { name: 'Round 2' })).toBeInTheDocument();
    });

    it('continues a review that did not pass, for another pass with its findings', async () => {
      addToken();
      visit('?run=r2');
      const { user } = render(<App />);
      const actions = within(await screen.findByRole('region', { name: 'Actions' }));

      await user.click(actions.getByRole('button', { name: 'Continue' }));

      expect(await screen.findByText('Continuing r2.')).toBeInTheDocument();
      expect(posted('continue')).toBe(true);
    });

    it('approves it anyway, once confirmed', async () => {
      addToken();
      visit('?run=r2');
      const { user } = render(<App />);
      const actions = within(await screen.findByRole('region', { name: 'Actions' }));

      await user.click(actions.getByRole('button', { name: 'Approve anyway' }));
      await user.click(actions.getByRole('button', { name: 'Confirm' }));

      expect(await screen.findByText('Approved r2 anyway.')).toBeInTheDocument();
      expect(posted('approve')).toBe(true);
    });

    it('discards it, previewing what it would delete first', async () => {
      addToken();
      visit('?run=r2');
      const { user } = render(<App />);
      const actions = within(await screen.findByRole('region', { name: 'Actions' }));

      await user.click(actions.getByRole('button', { name: 'Discard' }));

      expect(await screen.findByText('Would delete r2.')).toBeInTheDocument();
      expect(posted('discard')).toBe(true);
    });
  });
});
