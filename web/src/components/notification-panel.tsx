import { use } from 'react';

import { useNow } from '@/hooks/use-now';
import { usePhoneLayout } from '@/hooks/use-phone-layout';
import { NotificationContext } from '@/lib/notification-context';
import type { FeedItem } from '@/lib/notification-feed';
import { cn } from '@/lib/utils';
import { formatRelative } from '#/run-view';

import { permissionHint } from './notify-hint';
import { SwitchField } from './settings-controls';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './ui/sheet';

interface ItemProps {
  readonly item: FeedItem;
  readonly unread: boolean;
  readonly now: number;
  readonly onOpen: (runId: string) => void;
}

const Item = ({ item, unread, now, onOpen }: ItemProps) => (
  <li>
    <button
      type="button"
      onClick={() => {
        onOpen(item.runId);
      }}
      className="flex w-full min-h-11 items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-1.5 size-2 shrink-0 rounded-full',
          item.attention ? 'bg-status-failed' : 'bg-status-done',
          !unread && 'opacity-30',
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('text-sm', unread && 'font-semibold')}>{item.title}</span>
        <span className="line-clamp-2 text-xs text-muted-foreground">{item.body}</span>
      </span>
      <time dateTime={item.at} className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatRelative(item.at, now)}
      </time>
    </button>
  </li>
);

interface NotificationPanelProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  // When the list was opened before: newer items read as new.
  readonly seenAt: string | null;
}

// What finished or needs you this week. A notification opens its run.
export const NotificationPanel = ({ open, onOpenChange, seenAt }: NotificationPanelProps) => {
  const { feed, onOpen, settings } = use(NotificationContext);
  const now = useNow(open);
  const phone = usePhoneLayout();
  const hint = permissionHint(settings.permission);
  const isUnread = (item: FeedItem) => seenAt === null || Date.parse(item.at) > Date.parse(seenAt);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={phone ? 'bottom' : 'right'} className="gap-4 p-6 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>What finished or needs you, over the last 7 days.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-1 border-b pb-3">
          <SwitchField
            label="Alerts on this device"
            checked={settings.notificationsOn}
            disabled={hint !== null}
            onChange={(on) => {
              if (on) {
                settings.enable();
              } else {
                settings.disable();
              }
            }}
          />
          <SwitchField
            label="Chime when a run needs you"
            checked={settings.soundOn}
            onChange={settings.setSound}
          />
          {hint === null ? null : <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        {feed.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing finished or needed you this week.</p>
        ) : (
          <ul className="-mx-3 flex flex-col gap-0.5 overflow-y-auto">
            {feed.map((item) => (
              <Item
                key={item.runId}
                item={item}
                unread={isUnread(item)}
                now={now}
                onOpen={(runId) => {
                  onOpenChange(false);
                  onOpen(runId);
                }}
              />
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  );
};
