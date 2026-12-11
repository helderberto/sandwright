import { makeRun } from '#/test-support';
import { NotificationContext } from '@/lib/notification-context';
import { notificationFeed } from '@/lib/notification-feed';
import { render, screen } from '@/test-support/render';

import { NotificationBell } from './notification-bell';

const NOW = Date.now();
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();

const FEED = notificationFeed({
  runs: [
    makeRun({ id: 'a', status: 'done', finishedAt: ago(5), commits: 3 }),
    makeRun({ id: 'b', status: 'failed', finishedAt: ago(1), error: 'tests failed' }),
  ],
  now: NOW,
});

const SETTINGS = {
  notificationsOn: false,
  soundOn: false,
  permission: 'default',
  enable: vi.fn(),
  disable: vi.fn(),
  setSound: vi.fn(),
} as const;

const renderBell = (onOpen = vi.fn()) =>
  render(
    <NotificationContext value={{ feed: FEED, onOpen, settings: SETTINGS }}>
      <NotificationBell />
    </NotificationContext>,
  );

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});

describe('NotificationBell', () => {
  it('counts what came since the list was last opened', () => {
    window.localStorage.setItem('sandwright:notifications-seen', ago(2));

    renderBell();

    expect(screen.getByRole('button', { name: 'Notifications, 1 unread' })).toHaveTextContent('1');
  });

  it('counts nothing on a first visit: a week of history is not news', () => {
    renderBell();

    expect(screen.getByRole('button', { name: 'Notifications' })).not.toHaveTextContent(/\d/);
  });

  it('lists every notification, newest first, and clears the count once opened', async () => {
    window.localStorage.setItem('sandwright:notifications-seen', ago(10));
    const { user } = renderBell();

    await user.click(screen.getByRole('button', { name: 'Notifications, 2 unread' }));

    const panel = await screen.findByRole('dialog', { name: 'Notifications' });
    const items = Array.from(panel.querySelectorAll('li')).map((item) => item.textContent);
    expect(items[0]).toContain('tests failed');
    expect(items[1]).toContain('3 commits');
    // The open dialog hides the page behind it from assistive tech.
    expect(screen.getByRole('button', { name: 'Notifications', hidden: true })).toBeInTheDocument();
  });

  it('opens the run behind a notification', async () => {
    const onOpen = vi.fn();
    const { user } = renderBell(onOpen);

    await user.click(screen.getByRole('button', { name: /^Notifications/ }));
    await user.click(await screen.findByRole('button', { name: /tests failed/ }));

    expect(onOpen).toHaveBeenCalledWith('b');
  });

  it('says so when nothing happened this week', async () => {
    const { user } = render(
      <NotificationContext value={{ feed: [], onOpen: vi.fn(), settings: SETTINGS }}>
        <NotificationBell />
      </NotificationContext>,
    );

    await user.click(screen.getByRole('button', { name: 'Notifications' }));

    expect(
      await screen.findByText('Nothing finished or needed you this week.'),
    ).toBeInTheDocument();
  });
});
