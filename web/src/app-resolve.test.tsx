import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const failed = (id: string) =>
  makeRun({
    id,
    name: `task-${id}`,
    status: 'failed',
    error: `promptArgs missing for #${id.length}0`,
    allowedActions: ['continue', 'retry', 'discard', 'resolve'],
  });

const RUNS = [failed('a'), failed('bb')];

const answer = (url: string) => {
  if (url === '/api/runs/a/resolve') {
    return Response.json({ ok: true, message: 'Resolved a: it no longer needs attention.' });
  }
  if (url === '/api/runs/bb/resolve') {
    return Response.json({ ok: false, reason: 'bb is already resolved.' }, { status: 409 });
  }
  return Response.json({ ok: true, version: '1.0.0', installed: '1.0.0', outdated: false });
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

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => Promise.resolve(answer(url))),
  );
  window.history.replaceState(null, '', '/');
  vi.mocked(useRuns).mockReturnValue({ runs: RUNS, connection: 'live', receivedAt: null });
});

describe('resolving from the dashboard', () => {
  describe('User Interactions', () => {
    it('resolves a group of runs, and shows each result as a toast', async () => {
      addToken();
      const { user } = render(<App />);
      await user.click(screen.getByRole('tab', { name: /Attention/ }));

      await user.type(screen.getByLabelText('Reason (optional)'), 'fixed');
      await user.click(screen.getByRole('button', { name: 'Resolve all 2' }));
      await user.click(screen.getByRole('button', { name: 'Confirm' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('bb is already resolved.');
      expect(screen.getByText('Resolved a: it no longer needs attention.')).toBeInTheDocument();
      expect(fetch).toHaveBeenCalledWith(
        '/api/runs/a/resolve',
        expect.objectContaining({ body: '{"reason":"fixed"}' }),
      );
    });
  });

  describe('Edge Cases', () => {
    it('offers no Resolve when the page has no write token, as in LAN mode', async () => {
      const { user } = render(<App />);
      await user.click(screen.getByRole('tab', { name: /Attention/ }));

      expect(screen.queryByRole('button', { name: /Resolve/ })).toBeNull();
    });
  });
});
