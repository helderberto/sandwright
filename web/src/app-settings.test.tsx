import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { formatTime } from '@/lib/display';
import { makeRun } from '#/test-support';
import { render, screen, waitFor, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const root = document.documentElement;

const QUEUED_AT = new Date(Date.now() - 5 * 60_000).toISOString();

const GROUPS = [
  ['Appearance', ['Appearance', 'Display']],
  ['Notifications', ['Notifications', 'Live updates']],
  ['About', ['About']],
] as const;

const group = (name: string) => within(screen.getByRole('region', { name }));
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
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  vi.mocked(useRuns).mockReturnValue({
    runs: [makeRun({ queuedAt: QUEUED_AT })],
    connection: 'live',
    receivedAt: null,
  });
  window.localStorage.clear();
  window.history.replaceState(null, '', '/settings');
});

afterEach(() => {
  root.classList.remove('dark', 'light');
  root.removeAttribute('data-palette');
  root.removeAttribute('data-density');
});

describe('settings view', () => {
  describe('Sections', () => {
    it('opens on Appearance, and keeps the section picked in the link', async () => {
      const { user } = render(<App />);

      expect(screen.getByRole('region', { name: 'Appearance' })).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();

      await user.click(screen.getByRole('tab', { name: 'Notifications' }));

      expect(screen.getByRole('region', { name: 'Notifications' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Live updates' })).toBeInTheDocument();
      expect(window.location.search).toBe('?section=notifications');
    });

    it('opens the section the link names', () => {
      window.history.replaceState(null, '', '/settings?section=about');
      render(<App />);

      expect(screen.getByRole('region', { name: 'About' })).toBeInTheDocument();
    });
  });

  describe('Rendering', () => {
    it('reaches every group from its section', async () => {
      const { user } = render(<App />);

      expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
      for (const [tab, names] of GROUPS) {
        await user.click(screen.getByRole('tab', { name: tab }));
        names.forEach((name) => {
          expect(screen.getByRole('region', { name })).toBeInTheDocument();
        });
      }
      expect(screen.queryByRole('tab', { name: /All/ })).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('opens from the header and goes back to the runs', async () => {
      window.history.replaceState(null, '', '/');
      const { user } = render(<App />);

      await user.click(screen.getByRole('link', { name: 'Settings' }));
      expect(window.location.pathname).toBe('/settings');
      expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Back to runs' }));
      expect(window.location.pathname).toBe('/');
      expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();
    });

    it('applies the mode at once and keeps it across a reload', async () => {
      const { user, unmount } = render(<App />);

      await user.click(group('Appearance').getByRole('radio', { name: 'Dark' }));
      expect(root).toHaveClass('dark');

      reload(unmount);
      expect(group('Appearance').getByRole('radio', { name: 'Dark' })).toBeChecked();
      expect(root).toHaveClass('dark');
    });

    it('applies the palette at once, in the header menu too, and keeps it across a reload', async () => {
      const { user, unmount } = render(<App />);

      await user.click(group('Appearance').getByRole('radio', { name: /Nord/ }));
      expect(root.dataset.palette).toBe('nord');
      await user.click(screen.getByRole('button', { name: /^Appearance:/ }));
      expect(screen.getByRole('menuitemradio', { name: 'Nord' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await user.keyboard('{Escape}');

      reload(unmount);
      expect(group('Appearance').getByRole('radio', { name: /Nord/ })).toBeChecked();
      expect(root.dataset.palette).toBe('nord');
    });

    it('pins the page to the mode of a one-mode palette, and frees it again', async () => {
      const { user } = render(<App />);
      await user.click(group('Appearance').getByRole('radio', { name: 'Light' }));
      expect(root).toHaveClass('light');

      await user.click(group('Appearance').getByRole('radio', { name: /^Vesper/ }));
      expect(root).toHaveClass('dark');
      expect(
        screen.getByText('This palette is dark only, so it ignores the mode.'),
      ).toBeInTheDocument();

      await user.click(group('Appearance').getByRole('radio', { name: /^Nord/ }));
      expect(root).toHaveClass('light');
    });

    it("starts on the machine config's theme until the device picks a palette", async () => {
      vi.mocked(fetch).mockImplementation((input) =>
        Promise.resolve(
          String(input).endsWith('/api/machine')
            ? Response.json({ theme: 'dracula' })
            : Response.json({}),
        ),
      );
      const { user } = render(<App />);

      await waitFor(() => {
        expect(root.dataset.palette).toBe('dracula');
      });
      expect(window.localStorage.getItem('sandwright:palette')).toBeNull();

      await user.click(group('Appearance').getByRole('radio', { name: /Nord/ }));
      expect(root.dataset.palette).toBe('nord');
    });

    it("keeps the palette a device chose over the machine config's theme", async () => {
      window.localStorage.setItem('sandwright:palette', 'graphite');
      vi.mocked(fetch).mockImplementation(() =>
        Promise.resolve(Response.json({ theme: 'dracula' })),
      );
      render(<App />);

      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(root.dataset.palette).toBe('graphite');
    });

    it('applies the density at once and keeps it across a reload', async () => {
      const { user, unmount } = render(<App />);

      await user.click(choice('Density').getByRole('radio', { name: 'Compact' }));
      expect(root.dataset.density).toBe('compact');

      reload(unmount);
      expect(choice('Density').getByRole('radio', { name: 'Compact' })).toBeChecked();
      expect(root.dataset.density).toBe('compact');
    });

    it('shows absolute times on the runs once chosen, across a reload', async () => {
      const { user, unmount } = render(<App />);

      await user.click(group('Display').getByRole('radio', { name: 'Absolute' }));
      reload(unmount);
      expect(group('Display').getByRole('radio', { name: 'Absolute' })).toBeChecked();

      window.history.replaceState(null, '', '/');
      reload(() => undefined);
      expect(screen.queryByText('5m ago')).not.toBeInTheDocument();
      expect(
        screen.getByText(formatTime({ iso: QUEUED_AT, now: Date.now(), times: 'absolute' })),
      ).toBeInTheDocument();
    });

    it('starts finished batches collapsed once chosen, across a reload', async () => {
      const { user, unmount } = render(<App />);

      await user.click(group('Display').getByRole('switch', { name: /finished batches/ }));
      reload(unmount);
      expect(group('Display').getByRole('switch', { name: /finished batches/ })).toBeChecked();

      window.history.replaceState(null, '', '/');
      const { user: next } = reload(() => undefined);
      expect(screen.queryByText('dark-mode.md')).not.toBeInTheDocument();

      await next.click(screen.getByRole('button', { name: /Expand batch/ }));
      expect(screen.getByText('dark-mode.md')).toBeInTheDocument();
    });

    it('sets the runs per page, in the header menu too, and keeps it across a reload', async () => {
      const { user, unmount } = render(<App />);

      await user.click(group('Display').getByRole('radio', { name: '200' }));
      await user.click(screen.getByRole('button', { name: /^Appearance:/ }));
      expect(screen.getByRole('menuitemradio', { name: '200' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await user.keyboard('{Escape}');

      reload(unmount);
      expect(group('Display').getByRole('radio', { name: '200' })).toBeChecked();
    });

    it('keeps live updates paused across a reload', async () => {
      window.history.replaceState(null, '', '/settings?section=notifications');
      const { user, unmount } = render(<App />);

      await user.click(group('Live updates').getByRole('switch', { name: 'Live updates' }));
      reload(unmount);
      expect(group('Live updates').getByRole('switch', { name: 'Live updates' })).not.toBeChecked();
    });
  });

  describe('Edge Cases', () => {
    it('shows relative times by default', () => {
      window.history.replaceState(null, '', '/');
      render(<App />);

      expect(screen.getByText('5m ago')).toBeInTheDocument();
    });
  });
});
