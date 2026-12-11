import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { setUpPhone } from '@/test-support/phone';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

beforeEach(() => {
  setUpPhone();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  vi.mocked(useRuns).mockReturnValue({ runs: [makeRun()], connection: 'live', receivedAt: null });
  window.history.replaceState(null, '', '/settings');
});

describe('settings on a phone', () => {
  it('keeps the phone header, with its bell and without the desktop controls', () => {
    render(<App />);

    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Settings' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: /^Notifications/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Appearance/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open the command palette' })).toBeNull();
  });
});
