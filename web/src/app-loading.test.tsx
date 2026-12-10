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
  it('shows the runs page skeleton in place until the runs arrive', () => {
    vi.mocked(useRuns).mockReturnValue({ runs: null, connection: 'connecting', receivedAt: null });

    render(<App />);

    expect(screen.getByRole('status', { name: 'Loading runs' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('region', { name: 'Summary' })).toBeNull();
  });

  it('shows the page once the runs are in', () => {
    vi.mocked(useRuns).mockReturnValue({
      runs: [makeRun({ id: 'a' })],
      connection: 'live',
      receivedAt: null,
    });

    render(<App />);

    expect(screen.getByRole('region', { name: 'Summary' })).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'Loading runs' })).toBeNull();
  });
});
