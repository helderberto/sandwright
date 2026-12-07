import { useRef, useState } from 'react';

import { Header } from '@/components/header';
import { KeyHints } from '@/components/key-hints';
import { ProjectFilter } from '@/components/project-filter';
import { ProjectSidebar, WIDE_QUERY } from '@/components/project-sidebar';
import { NotifyPrompt } from '@/components/notify-prompt';
import { PlanLimitBanner } from '@/components/plan-limit-banner';
import { RunSheet } from '@/components/run-sheet';
import { RunToolbar } from '@/components/run-toolbar';
import { CauseGroups } from '@/components/cause-groups';
import { RunsPanel } from '@/components/runs-panel';
import { ShortcutsDialog } from '@/components/shortcuts-dialog';
import { Toasts } from '@/components/toasts';
import { ErrorState, ListSkeleton } from '@/components/states';
import { SummarySkeleton, SummaryStrip } from '@/components/summary-strip';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { TooltipProvider } from '@/components/ui/tooltip';
import { UpdateBanner, VersionFooter } from '@/components/version-notice';
import { useAnnouncement } from '@/hooks/use-announcement';
import { useAttentionBadge } from '@/hooks/use-attention-badge';
import { useDashboardShortcuts } from '@/hooks/use-dashboard-shortcuts';
import { useHealth } from '@/hooks/use-health';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useNotificationSettings } from '@/hooks/use-notification-settings';
import { useNow } from '@/hooks/use-now';
import { useRail } from '@/hooks/use-rail';
import { useRunNotifications } from '@/hooks/use-run-notifications';
import { useRuns } from '@/hooks/use-runs';
import { useTheme } from '@/hooks/use-theme';
import { useToasts } from '@/hooks/use-toasts';
import { useViewState } from '@/hooks/use-view-state';
import { attentionCount } from '@/lib/notify';
import { createAct, createBulk, createResolve, readCsrfToken } from '@/lib/run-actions';
import { filterByProject, listProjects } from '@/lib/projects';
import { filterRuns, groupByBatch, isRunTab, repoName, RUN_TABS, tabCounts } from '@/lib/runs';
import { toQuery } from '@/lib/view-state';

export const App = () => {
  const { runs, connection } = useRuns();
  const health = useHealth();
  const rail = useRail();
  const theme = useTheme();
  const notifications = useNotificationSettings();
  const toaster = useToasts();
  const writer = { token: readCsrfToken(), show: toaster.show };
  const onResolve = createResolve(writer);
  const onAct = createAct(writer);
  const onBulk = createBulk(writer);
  const [view, changeView] = useViewState();
  const { tab, query, project } = view;
  const wide = useMediaQuery(WIDE_QUERY);
  const [cursorId, setCursorId] = useState<string | null>(view.run);
  const sheetOpen = view.run !== null;
  const [follow, setFollow] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [message, announce] = useAnnouncement();
  const searchRef = useRef<HTMLInputElement>(null);
  const now = useNow(runs?.some((run) => run.status === 'running') ?? false);
  const projects = listProjects(runs ?? []);
  const knownProject = projects.some((option) => option.repo === project) ? project : null;
  const projectRuns = runs === null ? null : filterByProject(runs, project);
  const batches = groupByBatch(filterRuns(projectRuns ?? [], { tab, query }));
  const ids = batches.flatMap((batch) => batch.runs.map((run) => run.id));
  const cursorOrRun = view.run ?? cursorId;
  const cursor = runs?.find((run) => run.id === cursorOrRun) ?? null;
  const setProject = (repo: string | null) => {
    changeView({ project: repo });
  };
  const missingProject =
    project !== null && projectRuns?.length === 0
      ? {
          name: repoName(project),
          allHref: `${window.location.pathname}${toQuery({ ...view, project: null })}`,
          onAll: () => {
            setProject(null);
          },
        }
      : null;
  const blocked = runs === null && (connection === 'offline' || connection === 'unauthorized');
  const changeTab = (value: string) => {
    if (isRunTab(value)) {
      changeView({ tab: value });
    }
  };
  const openRun = (id: string) => {
    setCursorId(id);
    setFollow(true);
    changeView({ run: id }, sheetOpen ? 'replace' : 'push');
  };

  useRunNotifications({ runs, settings: notifications, onOpen: openRun });
  useAttentionBadge(attentionCount(runs ?? []));
  useDashboardShortcuts({
    ids,
    cursor,
    sheetOpen,
    helpOpen,
    searchRef,
    notifications,
    preference: theme.preference,
    setPreference: theme.setPreference,
    setCursor: setCursorId,
    openRun,
    setTab: changeTab,
    toggleFollow: () => {
      setFollow((on) => !on);
    },
    toggleRail: rail.toggle,
    setHelpOpen,
    announce,
    act: onAct,
    resolve: onResolve,
  });

  return (
    <TooltipProvider>
      <Header connection={connection} notifications={notifications} theme={theme} />
      <main className="mx-auto flex max-w-[120rem] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16">
        <UpdateBanner health={health} />
        <PlanLimitBanner runs={runs ?? []} />
        {runs === null ? null : <NotifyPrompt settings={notifications} />}
        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <ProjectSidebar
            runs={runs ?? []}
            rail={rail}
            writers={{ onAct, onResolve }}
            value={project}
            now={now}
            onView={changeView}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            {blocked ? <ErrorState unauthorized={connection === 'unauthorized'} /> : null}
            {!blocked && runs === null ? <SummarySkeleton /> : null}
            {runs === null ? null : <SummaryStrip runs={projectRuns ?? runs} now={now} />}
            <Tabs hidden={blocked} value={tab} onValueChange={changeTab} className="gap-4">
              <RunToolbar
                query={query}
                counts={tabCounts(projectRuns ?? [])}
                onQueryChange={(value) => {
                  changeView({ query: value }, 'replace');
                }}
                searchRef={searchRef}
              >
                {wide ? null : (
                  <ProjectFilter projects={projects} value={knownProject} onChange={setProject} />
                )}
              </RunToolbar>
              {RUN_TABS.map((value) => (
                <TabsContent key={value} value={value} className="flex flex-col gap-4 outline-none">
                  {value === 'attention' ? (
                    <CauseGroups
                      runs={filterRuns(projectRuns ?? [], { tab: value, query })}
                      onOpen={openRun}
                      onResolve={onResolve}
                      onBulk={onBulk}
                    />
                  ) : null}
                  {runs === null ? (
                    <ListSkeleton />
                  ) : (
                    <RunsPanel
                      total={runs.length}
                      batches={batches}
                      now={now}
                      cursorId={cursorOrRun}
                      missingProject={missingProject}
                      onOpen={openRun}
                      onReset={() => {
                        changeView({ tab: 'all', query: '', project: null });
                      }}
                    />
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </div>
        <VersionFooter health={health} />
      </main>
      <KeyHints
        message={message}
        onHelp={() => {
          setHelpOpen(true);
        }}
      />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
      <RunSheet
        run={cursor}
        open={sheetOpen}
        now={now}
        follow={follow}
        onFollowChange={setFollow}
        onClose={() => {
          changeView({ run: null });
        }}
        onResolve={onResolve}
        onAct={onAct}
        onOpen={openRun}
      />
      <Toasts toasts={toaster.toasts} onDismiss={toaster.dismiss} />
    </TooltipProvider>
  );
};
