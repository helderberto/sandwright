import { SettingsIcon } from 'lucide-react';

import { followLink, SETTINGS_PATH } from '@/hooks/use-page';
import type { Connection } from '@/hooks/use-runs';
import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

import { ConnectionIndicator } from './connection-indicator';
import { NotificationBell } from './notification-bell';

interface PhoneHeaderProps {
  readonly connection: Connection;
  // A pull past the threshold: letting go refreshes.
  readonly pulling: boolean;
}

// The live connection's state, where a pull to refresh starts.
export const PhoneHeader = ({ connection, pulling }: PhoneHeaderProps) => (
  <header className="sticky top-0 z-40 bg-shell pt-[env(safe-area-inset-top)] text-shell-foreground">
    <div className="flex h-14 items-center gap-3 px-4">
      <span className="text-[0.9375rem] font-extrabold tracking-[-0.02em] uppercase">
        sandwright
      </span>
      <ConnectionIndicator connection={connection} />
      <NotificationBell className={cn(TAP, 'ml-auto')} />
      <a
        href={SETTINGS_PATH}
        aria-label="Settings"
        className={cn(
          TAP,
          'inline-flex items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-shell-foreground',
        )}
        onClick={followLink}
      >
        <SettingsIcon className="size-5" aria-hidden="true" />
      </a>
    </div>
    {pulling ? (
      <p className="pb-2 text-center text-xs text-shell-muted">Release to refresh</p>
    ) : null}
  </header>
);
