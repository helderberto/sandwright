import { NewspaperIcon, SettingsIcon } from 'lucide-react';

import markDark from '@/assets/mark-dark.svg';
import { Button } from '@/components/ui/button';
import type { InstallPrompt } from '@/hooks/use-install-prompt';
import { followLink, REPORT_PATH, SETTINGS_PATH } from '@/hooks/use-page';
import type { NotificationSettings } from '@/hooks/use-notification-settings';
import type { PageSizeSetting } from '@/hooks/use-run-pages';
import type { Connection } from '@/hooks/use-runs';
import type { ThemePreference } from '@/lib/theme';

import { ConnectionIndicator } from './connection-indicator';
import { InstallItems } from './install-items';
import { MachineBadge } from './machine-badge';
import { NotifyMenu } from './notify-menu';
import { PageSizeItems } from './page-size-items';
import { ThemeToggle } from './theme-toggle';

export const Header = ({
  connection,
  notifications,
  theme,
  pageSize,
  install,
  machineName,
}: {
  readonly connection: Connection;
  readonly notifications: NotificationSettings;
  readonly theme: {
    readonly preference: ThemePreference;
    readonly setPreference: (preference: ThemePreference) => void;
  };
  readonly pageSize: PageSizeSetting;
  readonly install: InstallPrompt;
  readonly machineName?: string;
}) => (
  <header className="sticky top-0 z-40 bg-shell text-shell-foreground">
    <div className="mx-auto flex h-14 max-w-[120rem] items-center gap-3 px-4 sm:px-6">
      <a
        href="/"
        className="flex items-center gap-2.5 rounded-md focus-visible:outline-shell-foreground"
        aria-label="sandwright dashboard"
      >
        <img src={markDark} alt="" className="size-8" width={32} height={32} />
        <span className="text-[0.9375rem] font-extrabold tracking-[-0.02em] uppercase">
          sandwright
        </span>
      </a>
      <span className="hidden text-sm text-shell-muted sm:inline">Runs</span>
      <div className="ml-auto flex items-center gap-1.5">
        <MachineBadge name={machineName} />
        <ConnectionIndicator connection={connection} />
        <NotifyMenu settings={notifications} />
        <ThemeToggle preference={theme.preference} setPreference={theme.setPreference}>
          <PageSizeItems setting={pageSize} />
          <InstallItems prompt={install} />
        </ThemeToggle>
        <Button variant="shell" size="icon" asChild>
          <a href={REPORT_PATH} aria-label="Morning report" onClick={followLink}>
            <NewspaperIcon />
          </a>
        </Button>
        <Button variant="shell" size="icon" asChild>
          <a href={SETTINGS_PATH} aria-label="Settings" onClick={followLink}>
            <SettingsIcon />
          </a>
        </Button>
      </div>
    </div>
  </header>
);
