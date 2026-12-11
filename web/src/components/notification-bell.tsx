import { BellIcon, BellOffIcon } from 'lucide-react';
import { lazy, Suspense, use, useState } from 'react';

import { NotificationContext } from '@/lib/notification-context';
import { unreadCount } from '@/lib/notification-feed';
import { readStored, store } from '@/lib/storage';
import { cn } from '@/lib/utils';

// The list and its dialog load on the first tap, so the header stays light.
const LazyNotificationPanel = lazy(() =>
  import('./notification-panel').then((module) => ({ default: module.NotificationPanel })),
);

export const SEEN_KEY = 'sandwright:notifications-seen';

// A first visit starts the count now: a week of history is not news.
const firstSeen = (): string => {
  const stored = readStored(SEEN_KEY);
  if (stored !== null) {
    return stored;
  }
  const now = new Date().toISOString();
  store({ key: SEEN_KEY, value: now });
  return now;
};

const badgeText = (count: number): string => (count > 9 ? '9+' : String(count));

interface NotificationBellProps {
  readonly className?: string;
}

export const NotificationBell = ({ className }: NotificationBellProps) => {
  const { feed, settings } = use(NotificationContext);
  const [seenAt, setSeenAt] = useState(firstSeen);
  // What was new when the list opened stays marked while it is open.
  const [shownSeenAt, setShownSeenAt] = useState<string | null>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  const unread = unreadCount({ feed, seenAt });
  const Icon = settings.notificationsOn ? BellIcon : BellOffIcon;

  const openList = () => {
    const now = new Date().toISOString();
    setShownSeenAt(seenAt);
    setSeenAt(now);
    store({ key: SEEN_KEY, value: now });
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        aria-label={unread === 0 ? 'Notifications' : `Notifications, ${unread} unread`}
        aria-haspopup="dialog"
        aria-expanded={open === true}
        aria-keyshortcuts="n"
        onClick={openList}
        className={cn(
          'relative inline-flex size-9 items-center justify-center rounded-md text-shell-foreground transition-colors hover:bg-shell-foreground/10 focus-visible:outline-2 focus-visible:outline-shell-foreground [&_svg]:size-4',
          className,
        )}
      >
        <Icon aria-hidden="true" />
        {unread === 0 ? null : (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] leading-none font-semibold text-primary-foreground tabular-nums"
          >
            {badgeText(unread)}
          </span>
        )}
      </button>
      {open === null ? null : (
        <Suspense fallback={null}>
          <LazyNotificationPanel open={open} onOpenChange={setOpen} seenAt={shownSeenAt} />
        </Suspense>
      )}
    </>
  );
};
