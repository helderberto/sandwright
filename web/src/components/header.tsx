import { ChartColumnIcon, NewspaperIcon, SettingsIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { INSIGHTS_PATH } from '@/lib/insights-path';
import type { InstallPrompt } from '@/hooks/use-install-prompt';
import { followLink, REPORT_PATH, SETTINGS_PATH } from '@/hooks/use-page';
import type { PageSizeSetting } from '@/hooks/use-run-pages';
import type { Connection } from '@/hooks/use-runs';
import type { ThemePreference } from '@/lib/theme';

import { HeaderControls, HeaderFrame } from './header-frame';
import { ConnectionIndicator } from './connection-indicator';
import { InstallItems } from './install-items';
import { MachineBadge } from './machine-badge';
import { NotificationBell } from './notification-bell';
import { PaletteHint } from './palette-hint';
import { PageSizeItems } from './page-size-items';
import { ThemeToggle } from './theme-toggle';

interface HeaderProps {
  readonly connection: Connection;
  readonly theme: {
    readonly preference: ThemePreference;
    readonly setPreference: (preference: ThemePreference) => void;
  };
  readonly pageSize: PageSizeSetting;
  readonly install: InstallPrompt;
  readonly machineName?: string;
  // Absent when no morning report is scheduled: then there is nothing to link.
  readonly reportAt?: string;
}

export const Header = ({
  connection,
  theme,
  pageSize,
  install,
  machineName,
  reportAt,
}: HeaderProps) => (
  <HeaderFrame>
    <HeaderControls>
      <PaletteHint />
      <MachineBadge name={machineName} />
      <ConnectionIndicator connection={connection} />
      <NotificationBell />
      <ThemeToggle preference={theme.preference} setPreference={theme.setPreference}>
        <PageSizeItems setting={pageSize} />
        <InstallItems prompt={install} />
      </ThemeToggle>
      {reportAt === undefined ? null : (
        <Button variant="shell" size="icon" asChild>
          <a href={REPORT_PATH} aria-label="Morning report" onClick={followLink}>
            <NewspaperIcon />
          </a>
        </Button>
      )}
      <Button variant="shell" size="icon" asChild>
        <a href={INSIGHTS_PATH} aria-label="Insights" onClick={followLink}>
          <ChartColumnIcon />
        </a>
      </Button>
      <Button variant="shell" size="icon" asChild>
        <a href={SETTINGS_PATH} aria-label="Settings" onClick={followLink}>
          <SettingsIcon />
        </a>
      </Button>
    </HeaderControls>
  </HeaderFrame>
);
