import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const RUNS = [
  makeRun({
    id: 'r1',
    name: 'task-r1',
    status: 'running',
    finishedAt: null,
    allowedActions: ['stop', 'stopBatch'],
  }),
];

// The log and work stay loading: these tests are about the buttons.
const answer = (url: string) =>
  url === '/api/runs/r1/stop'
    ? Promise.resolve(Response.json({ ok: true, message: 'Asked r1 to stop.' }))
    : new Promise<Response>(() => undefined);

const addToken = () => {
  const meta = document.createElement('meta');
  meta.name = 'sandwright-csrf';
  meta.content = TOKEN;
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
};

// happy-dom has no scrollTo, which the drawer's log calls to follow its end.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
});

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => answer(url)),
  );
  window.history.replaceState(null, '', '/?run=r1');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('run actions from the dashboard', () => {
  describe('User Interactions', () => {
    it('stops a run from its drawer, and shows the result', async () => {
      addToken();
      const { user } = render(<App />);
      const actions = within(await screen.findByRole('region', { name: 'Actions' }));

      await user.click(actions.getByRole('button', { name: 'Stop' }));

      expect(await screen.findByText('Asked r1 to stop.')).toBeInTheDocument();
    });

    it('stops the selected run with s', async () => {
      addToken();
      const { user } = render(<App />);
      await screen.findByRole('region', { name: 'Actions' });

      await user.keyboard('s');

      expect(fetch).toHaveBeenCalledWith('/api/runs/r1/stop', expect.anything());
    });
  });

  describe('Edge Cases', () => {
    it('hides the buttons when the page has no write token, as in LAN mode', async () => {
      render(<App />);
      await screen.findByRole('dialog');

      expect(screen.queryByRole('region', { name: 'Actions' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
    });
  });
});
