import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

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
  window.history.replaceState(null, '', '/');
});

describe('first load', () => {
  it('holds the page back, unseen, until the runs arrive, so notices cannot push it', () => {
    vi.mocked(useRuns).mockReturnValue({ runs: null, connection: 'connecting', receivedAt: null });

    render(<App />);

    const summary = screen.getByRole('region', { name: 'Summary' });
    expect(summary.closest('.invisible')).not.toBeNull();
    expect(summary.closest('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows the page once the runs are in', () => {
    vi.mocked(useRuns).mockReturnValue({
      runs: [makeRun({ id: 'a' })],
      connection: 'live',
      receivedAt: null,
    });

    render(<App />);

    expect(screen.getByRole('region', { name: 'Summary' }).closest('.invisible')).toBeNull();
  });
});
