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
    status: 'incomplete',
    error: 'Budget exceeded',
    finishedAt: new Date().toISOString(),
    allowedActions: ['continue', 'retry', 'discard', 'resolve'],
  }),
];

const addToken = () => {
  const meta = document.createElement('meta');
  meta.name = 'sandwright-csrf';
  meta.content = TOKEN;
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
};

const stubContinue = (answer: Promise<Response>) => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      url === '/api/runs/r1/continue' ? answer : new Promise<Response>(() => undefined),
    ),
  );
};

const list = () => screen.getByRole('region', { name: 'Batch batch-1' });

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  stubContinue(new Promise<Response>(() => undefined));
  window.history.replaceState(null, '', '/?tab=attention');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('one-click actions on Needs attention', () => {
  describe('User Interactions', () => {
    it('takes the run off the list as soon as its action starts', async () => {
      addToken();
      const { user } = render(<App />);

      await user.click(within(list()).getByRole('button', { name: 'Continue' }));

      expect(fetch).toHaveBeenCalledWith('/api/runs/r1/continue', expect.anything());
      expect(screen.queryByRole('button', { name: 'task-r1' })).toBeNull();
    });

    it('puts the run back with the error when its action fails', async () => {
      addToken();
      stubContinue(Promise.resolve(Response.json({ ok: false, reason: 'r1 has no branch.' })));
      const { user } = render(<App />);

      await user.click(within(list()).getByRole('button', { name: 'Continue' }));

      expect(await within(list()).findByText('r1 has no branch.')).toBeInTheDocument();
      expect(within(list()).getByRole('button', { name: 'task-r1' })).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('shows no action buttons when the page has no write token, as in LAN mode', () => {
      render(<App />);

      expect(within(list()).getByRole('button', { name: 'task-r1' })).toBeInTheDocument();
      expect(within(list()).queryByRole('button', { name: /Continue|Retry|Resolve/ })).toBeNull();
      expect(screen.queryByRole('button', { name: /More actions/ })).toBeNull();
    });

    it('keeps the buttons off the other tabs', () => {
      addToken();
      window.history.replaceState(null, '', '/');
      render(<App />);

      expect(within(list()).queryByRole('button', { name: 'Continue' })).toBeNull();
    });
  });
});
