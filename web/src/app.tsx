import { AnnounceContext } from '@/components/announce-context';
import { DisplayContext } from '@/components/display-context';
import { Header } from '@/components/header';
import { PairDevice } from '@/components/pair-device';
import { SettingsView } from '@/components/settings-view';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useAnnouncement } from '@/hooks/use-announcement';
import { useAttentionBadge } from '@/hooks/use-attention-badge';
import { useDisplaySettings } from '@/hooks/use-display-settings';
import { useHealth } from '@/hooks/use-health';
import { useInstallPrompt } from '@/hooks/use-install-prompt';
import { useLiveRuns } from '@/hooks/use-live-runs';
import { useNotificationSettings } from '@/hooks/use-notification-settings';
import { usePhoneLayout } from '@/hooks/use-phone-layout';
import { navigate, usePage } from '@/hooks/use-page';
import { useRail } from '@/hooks/use-rail';
import { useRunAnnouncements } from '@/hooks/use-run-announcements';
import { useRunNotifications } from '@/hooks/use-run-notifications';
import { usePageSize } from '@/hooks/use-run-pages';
import { useRuns } from '@/hooks/use-runs';
import { useTheme } from '@/hooks/use-theme';
import { attentionCount } from '@/lib/notify';
import { readCsrfToken } from '@/lib/run-actions';
import { isThisMachine } from '@/lib/this-machine';
import { PhonePage } from '@/phone-page';
import { RunsPage } from '@/runs-page';

// What every page shares: the live runs, notifications and settings. The URL picks the page.
export const App = () => {
  const { runs, connection, receivedAt } = useRuns();
  const live = useLiveRuns(runs);
  const page = usePage();
  const health = useHealth();
  const rail = useRail();
  const theme = useTheme();
  const notifications = useNotificationSettings();
  const display = useDisplaySettings();
  const pageSize = usePageSize();
  const install = useInstallPrompt();
  const phone = usePhoneLayout() && page === 'runs' && connection !== 'unauthorized';

  // Notifications and the tab's badge follow the runs as they are, even while the list is paused.
  useRunNotifications({
    runs,
    settings: notifications,
    onOpen: (id) => {
      navigate(`/?run=${encodeURIComponent(id)}`);
    },
  });
  useAttentionBadge(attentionCount(runs ?? []));
  const [spoken, announce] = useAnnouncement();
  useRunAnnouncements({ runs, announce });

  return (
    <AnnounceContext value={announce}>
      <TooltipProvider>
        <DisplayContext value={display.display}>
          {phone ? null : (
            <Header
              connection={connection}
              notifications={notifications}
              theme={theme}
              pageSize={pageSize}
              install={install}
            />
          )}
          {connection === 'unauthorized' ? (
            <PairDevice
              onPaired={() => {
                window.location.replace('/');
              }}
            />
          ) : page === 'settings' ? (
            <SettingsView
              theme={theme}
              live={live}
              connection={connection}
              receivedAt={receivedAt}
              notifications={notifications}
              pageSize={pageSize}
              display={display}
              health={health}
              machine={rail.machine}
              lan={readCsrfToken() === null || !isThisMachine()}
              writeToken={isThisMachine() ? readCsrfToken() : null}
              install={install}
            />
          ) : phone ? (
            <PhonePage runs={live.runs ?? []} connection={connection} />
          ) : (
            <RunsPage
              live={live}
              connection={connection}
              health={health}
              rail={rail}
              theme={theme}
              notifications={notifications}
              pageSize={pageSize.size}
            />
          )}
        </DisplayContext>
      </TooltipProvider>
      <p role="status" aria-label="Announcements" className="sr-only">
        {spoken}
      </p>
    </AnnounceContext>
  );
};
