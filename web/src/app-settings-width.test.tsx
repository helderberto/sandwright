import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const root = document.documentElement;

const choice = (name: string) => within(screen.getByRole('group', { name }));

const reload = (unmount: () => void) => {
  unmount();
  return render(<App />);
};

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.mocked(useRuns).mockReturnValue({ runs: [makeRun()], connection: 'live', receivedAt: null });
  window.localStorage.clear();
  window.history.replaceState(null, '', '/settings');
});

afterEach(() => {
  root.removeAttribute('data-width');
});

describe('page width', () => {
  it('fills the screen by default, and narrows every page once Compact width is chosen', async () => {
    const { user, unmount } = render(<App />);
    expect(choice('Page width').getByRole('radio', { name: 'Wide' })).toBeChecked();
    expect(root.dataset.width).toBe('wide');

    await user.click(choice('Page width').getByRole('radio', { name: 'Compact' }));
    expect(root.dataset.width).toBe('compact');

    reload(unmount);
    expect(choice('Page width').getByRole('radio', { name: 'Compact' })).toBeChecked();
    expect(root.dataset.width).toBe('compact');
  });
});
