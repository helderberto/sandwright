import { Suspense, useCallback, useEffect, useMemo } from 'react';

import { AnnounceContext } from '@/components/announce-context';
import { DisplayContext } from '@/components/display-context';
import {
  LazyHeader,
  LazyInsightsPage,
  LazyPhoneHeader,
  LazyPairDevice,
  LazyPhonePage,
  LazyReportPage,
  LazyRunPage,
  LazyRunsPage,
  LazySettingsView,
} from '@/lazy-pages';
import {
  PhoneSkeleton,
  ReportSkeleton,
  RunPageSkeleton,
  SettingsSkeleton,
} from '@/components/detail-skeletons';
import { InsightsSkeleton } from '@/components/insights-skeleton';
import { HeaderShell } from '@/components/header-frame';
import { NewVersionNotice } from '@/components/new-version-notice';
import { RunsSkeleton } from '@/components/page-skeletons';
import { loadRunsPage } from '@/load-runs-page';
import { ScreenSkeleton } from '@/components/states';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useAnnouncement } from '@/hooks/use-announcement';
import { useAttentionBadge } from '@/hooks/use-attention-badge';
import { useDisplaySettings } from '@/hooks/use-display-settings';
import { useHealth } from '@/hooks/use-health';
import { useInstallPrompt } from '@/hooks/use-install-prompt';
import { useLiveRuns } from '@/hooks/use-live-runs';
import { useNotificationSettings } from '@/hooks/use-notification-settings';
import { useDefaultPalette } from '@/hooks/use-palette';
import { usePhoneLayout } from '@/hooks/use-phone-layout';
import { navigate, runPagePath, usePage, useRunPageId } from '@/hooks/use-page';
import { useRail } from '@/hooks/use-rail';
import { useRunAnnouncements } from '@/hooks/use-run-announcements';
import { useRunNotifications } from '@/hooks/use-run-notifications';
import { usePageSize } from '@/hooks/use-run-pages';
import { useRuns } from '@/hooks/use-runs';
import { useTheme } from '@/hooks/use-theme';
import { attentionCount } from '@/lib/notify';
import { pageState } from '@/lib/page-class';
import { readCsrfToken } from '@/lib/run-actions';
import { NotificationContext } from '@/lib/notification-context';
import { notificationFeed } from '@/lib/notification-feed';
import { ServerContext } from '@/lib/server-context';
import { isThisMachine } from '@/lib/this-machine';

// What every page shares: the live runs, notifications and settings. The URL picks the page.
export const App = () => {
  const { runs, connection, receivedAt } = useRuns();
  const live = useLiveRuns(runs);
  const page = usePage();
  const runPageId = useRunPageId();
  const health = useHealth();
  const rail = useRail();
  const theme = useTheme();
  useDefaultPalette(rail.machine.theme);
  const notifications = useNotificationSettings();
  const display = useDisplaySettings();
  const pageSize = usePageSize();
  const install = useInstallPrompt();
  const loadingRuns = pageState({ runs, connection }).loading;
  const phoneLayout = usePhoneLayout() && connection !== 'unauthorized';
  const phone = phoneLayout && page === 'runs';
  useEffect(() => {
    if (!phone) {
      void loadRunsPage();
    }
  }, [phone]);

  // Notifications and the tab's badge follow the runs as they are, even while the list is paused.
  useRunNotifications({
    runs,
    settings: notifications,
    onOpen: (id) => {
      navigate(`/?run=${encodeURIComponent(id)}`);
    },
  });
  useAttentionBadge(attentionCount(runs ?? []));
  // Aged from when the runs arrived, so the list holds still between updates.
  const feed = useMemo(
    () => notificationFeed({ runs: runs ?? [], now: receivedAt ?? 0 }),
    [runs, receivedAt],
  );
  const openRun = useCallback(
    (id: string) => {
      navigate(phoneLayout ? runPagePath(id) : `/?run=${encodeURIComponent(id)}`);
    },
    [phoneLayout],
  );
  const maxAgents = rail.machine.maxAgents;
  const server = useMemo(() => {
    const running = (runs ?? []).filter((run) => run.status === 'running').length;
    return { health, receivedAt, running, maxAgents };
  }, [health, receivedAt, runs, maxAgents]);
  const notification = useMemo(
    () => ({ feed, onOpen: openRun, settings: notifications }),
    [feed, openRun, notifications],
  );
  const [spoken, announce] = useAnnouncement();
  useRunAnnouncements({ runs, announce });

  return (
    <AnnounceContext value={announce}>
      <ServerContext value={server}>
        <NotificationContext value={notification}>
          <TooltipProvider>
            <DisplayContext value={display.display}>
              {phone ? null : phoneLayout ? (
                <Suspense
                  fallback={<div className="h-14 bg-shell pt-[env(safe-area-inset-top)]" />}
                >
                  <LazyPhoneHeader connection={connection} pulling={false} />
                </Suspense>
              ) : (
                <Suspense fallback={<HeaderShell />}>
                  <LazyHeader
                    connection={connection}
                    theme={theme}
                    pageSize={pageSize}
                    install={install}
                    machineName={rail.machine.machineName}
                    reportAt={rail.machine.reportAt}
                  />
                </Suspense>
              )}
              {connection === 'unauthorized' ? (
                <Suspense fallback={<ScreenSkeleton label="Loading pairing" />}>
                  <LazyPairDevice
                    onPaired={() => {
                      window.location.replace('/');
                    }}
                  />
                </Suspense>
              ) : page === 'settings' ? (
                <Suspense fallback={<SettingsSkeleton />}>
                  <LazySettingsView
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
                </Suspense>
              ) : page === 'report' ? (
                <Suspense fallback={<ReportSkeleton />}>
                  <LazyReportPage />
                </Suspense>
              ) : page === 'insights' ? (
                <Suspense fallback={<InsightsSkeleton />}>
                  <LazyInsightsPage runs={live.runs} />
                </Suspense>
              ) : page === 'run' && runPageId !== null ? (
                <Suspense fallback={<RunPageSkeleton />}>
                  <LazyRunPage
                    runs={live.runs}
                    id={runPageId}
                    onOpen={(id) => {
                      navigate(runPagePath(id));
                    }}
                  />
                </Suspense>
              ) : phone ? (
                <Suspense fallback={<PhoneSkeleton />}>
                  <LazyPhonePage runs={live.runs ?? []} connection={connection} />
                </Suspense>
              ) : (
                <Suspense fallback={<RunsSkeleton />}>
                  {loadingRuns ? (
                    <RunsSkeleton />
                  ) : (
                    <LazyRunsPage
                      live={live}
                      connection={connection}
                      health={health}
                      rail={rail}
                      theme={theme}
                      notifications={notifications}
                      pageSize={pageSize.size}
                    />
                  )}
                </Suspense>
              )}
            </DisplayContext>
          </TooltipProvider>
        </NotificationContext>
      </ServerContext>
      <NewVersionNotice health={health} phone={phoneLayout} />
      <p role="status" aria-label="Announcements" className="sr-only">
        {spoken}
      </p>
    </AnnounceContext>
  );
};
