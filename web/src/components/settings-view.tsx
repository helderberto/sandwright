import { ArrowLeftIcon } from 'lucide-react';

import type { Display } from '@/hooks/use-display-settings';
import type { InstallPrompt } from '@/hooks/use-install-prompt';
import type { LiveRuns } from '@/hooks/use-live-runs';
import type { PageSizeSetting } from '@/hooks/use-run-pages';
import type { NotificationSettings } from '@/hooks/use-notification-settings';
import { followLink } from '@/hooks/use-page';
import type { Connection } from '@/hooks/use-runs';
import type { ThemePreference } from '@/lib/theme';
import type { MachinePayload } from '@/lib/machine-types';
import type { HealthPayload } from '@/lib/types';

import { SettingsAbout } from './settings-about';
import { SettingsAppearance } from './settings-appearance';
import { SettingsDevices } from './settings-devices';
import { SettingsDisplay } from './settings-display';
import { SettingsInstall } from './settings-install';
import { SettingsLive } from './settings-live';
import { SettingsNotifications } from './settings-notifications';

export interface SettingsProps {
  readonly theme: {
    readonly preference: ThemePreference;
    readonly setPreference: (preference: ThemePreference) => void;
  };
  readonly live: LiveRuns;
  readonly connection: Connection;
  readonly receivedAt: number | null;
  readonly notifications: NotificationSettings;
  readonly display: Display;
  readonly pageSize: PageSizeSetting;
  readonly health: HealthPayload | null;
  readonly machine: MachinePayload;
  readonly lan: boolean;
  // The page's write token: only this machine's page has one.
  readonly writeToken: string | null;
  readonly install: InstallPrompt;
}

// Every setting lives in this browser and applies at once. Only Devices writes to the server.
export const SettingsView = (props: SettingsProps) => (
  <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16">
    <a
      href="/"
      onClick={followLink}
      className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      Back to runs
    </a>
    <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
    <SettingsAppearance
      preference={props.theme.preference}
      setPreference={props.theme.setPreference}
    />
    <SettingsLive live={props.live} connection={props.connection} receivedAt={props.receivedAt} />
    <SettingsNotifications settings={props.notifications} />
    <SettingsInstall prompt={props.install} />
    <SettingsDisplay {...props.display} pageSize={props.pageSize} />
    {props.writeToken === null ? null : <SettingsDevices token={props.writeToken} />}
    <SettingsAbout health={props.health} machine={props.machine} lan={props.lan} />
  </main>
);
