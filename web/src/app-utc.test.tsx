import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const STAMP = 'Jan 10, 23:30:05';

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  vi.mocked(useRuns).mockReturnValue({
    runs: [
      makeRun({
        status: 'running',
        startedAt: '2026-01-10T23:30:05.000Z',
        finishedAt: null,
      }),
    ],
    connection: 'live',
    receivedAt: null,
  });
  window.localStorage.clear();
  window.history.replaceState(null, '', '/settings');
});

describe('UTC switch', () => {
  it('shows times in UTC and keeps the choice across a reload', async () => {
    const { user, unmount } = render(<App />);

    await user.click(screen.getByRole('switch', { name: 'Show times in UTC' }));
    window.history.replaceState(null, '', '/?window=all');
    unmount();
    render(<App />);

    expect((await screen.findAllByText(STAMP)).length).toBeGreaterThan(0);
  });
});
