import { ArrowLeftIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import type { Display } from '@/hooks/use-display-settings';
import type { InstallPrompt } from '@/hooks/use-install-prompt';
import type { LiveRuns } from '@/hooks/use-live-runs';
import type { PageSizeSetting } from '@/hooks/use-run-pages';
import type { NotificationSettings } from '@/hooks/use-notification-settings';
import { followLink } from '@/hooks/use-page';
import type { Connection } from '@/hooks/use-runs';
import { SETTINGS_SECTIONS, settingsSection } from '@/lib/settings-section';
import { cn } from '@/lib/utils';
import type { ThemePreference } from '@/lib/theme';
import type { MachinePayload } from '@/lib/machine-types';
import type { HealthPayload } from '@/lib/types';

import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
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

const SectionBody = ({
  children,
  wide = false,
}: {
  readonly children: ReactNode;
  // The first group takes the room and the second a narrow column, as the palettes need.
  readonly wide?: boolean;
}) => (
  <div
    className={cn(
      'grid min-w-0 flex-1 items-start gap-6',
      wide ? 'xl:grid-cols-[minmax(0,1fr)_--spacing(96)]' : 'xl:grid-cols-2',
    )}
  >
    {children}
  </div>
);

// Every setting lives in this browser and applies at once. Only Devices writes to the server.
export const SettingsView = (props: SettingsProps) => {
  const [section, setSection] = useState(() => settingsSection(window.location.search));
  const pick = (value: string) => {
    const next = settingsSection(`?section=${value}`);
    setSection(next);
    window.history.replaceState(window.history.state, '', `?section=${next}`);
  };
  return (
    <main className="mx-auto flex w-full max-w-page flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16">
      <a
        href="/"
        onClick={followLink}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to runs
      </a>
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
      <Tabs value={section} onValueChange={pick} className="gap-6 lg:flex-row lg:items-start">
        <TabsList className="w-full justify-start overflow-x-auto lg:sticky lg:top-20 lg:h-auto lg:w-48 lg:shrink-0 lg:flex-col lg:items-stretch">
          {SETTINGS_SECTIONS.map(({ id, label }) => (
            <TabsTrigger key={id} value={id} className="flex-none lg:h-9 lg:justify-start">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="appearance">
          <SectionBody wide>
            <SettingsAppearance
              preference={props.theme.preference}
              setPreference={props.theme.setPreference}
            />
            <SettingsDisplay {...props.display} pageSize={props.pageSize} />
          </SectionBody>
        </TabsContent>
        <TabsContent value="notifications">
          <SectionBody>
            <SettingsNotifications settings={props.notifications} />
            <SettingsLive
              live={props.live}
              connection={props.connection}
              receivedAt={props.receivedAt}
            />
          </SectionBody>
        </TabsContent>
        <TabsContent value="devices">
          <SectionBody>
            <SettingsInstall prompt={props.install} />
            {props.writeToken === null ? null : <SettingsDevices token={props.writeToken} />}
          </SectionBody>
        </TabsContent>
        <TabsContent value="about">
          <SettingsAbout health={props.health} machine={props.machine} lan={props.lan} />
        </TabsContent>
      </Tabs>
    </main>
  );
};
