import { useRef, useState } from 'react';

import { KeyHints } from '@/components/key-hints';
import { LimitsLine } from '@/components/limits-line';
import { ProjectSidebar } from '@/components/project-sidebar';
import { PageNotices } from '@/components/page-notices';
import { ProjectOverview } from '@/components/project-overview';
import { RunFilters } from '@/components/run-filters';
import { RunSheet } from '@/components/run-sheet';
import { RunToolbar } from '@/components/run-toolbar';
import { RunsPanel } from '@/components/runs-panel';
import { TabBody } from '@/components/tab-body';
import { UpNext } from '@/components/up-next';
import { ShortcutsDialog } from '@/components/shortcuts-dialog';
import { Toasts } from '@/components/toasts';
import { TriageMode } from '@/components/triage-view';
import { ErrorState } from '@/components/states';
import { SummaryStrip } from '@/components/summary-strip';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { VersionFooter } from '@/components/version-notice';
import { useAnnouncement } from '@/hooks/use-announcement';
import { useDashboardShortcuts } from '@/hooks/use-dashboard-shortcuts';
import { useNow } from '@/hooks/use-now';
import { useRunPages } from '@/hooks/use-run-pages';
import { usePageWriters } from '@/hooks/use-page-writers';
import { useViewState } from '@/hooks/use-view-state';
import { useTriageMode } from '@/hooks/use-triage-mode';
import { filterByProject, listProjects, railOrder } from '#/run-view';
import { missingProject } from '@/lib/missing-project';
import { filterByOrigin } from '@/lib/origins';
import { shownOnTab } from '@/lib/quick-actions';
import { filterRuns, isRunTab, RUN_TABS, tabCounts, type RunTab } from '#/run-view';
import type { RunsPageProps } from '@/runs-page-props';

export const RunsPage = (props: RunsPageProps) => {
  const { live, connection, health, rail, theme, notifications, pageSize } = props;
  const { runs } = live;
  const { toaster, onResolve, onAct, onBulk, quick } = usePageWriters(runs ?? []);
  const [view, changeView, summaryWindow] = useViewState();
  const { tab, query, project, origin } = view;
  const [cursorId, setCursorId] = useState<string | null>(view.run);
  const sheetOpen = view.run !== null;
  const [follow, setFollow] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [message, announce] = useAnnouncement();
  const searchRef = useRef<HTMLInputElement>(null);
  const now = useNow(runs?.some((run) => run.status === 'running') ?? false);
  const projects = listProjects(runs ?? []);
  const projectRuns = runs === null ? null : filterByOrigin(filterByProject(runs, project), origin);
  const tabRuns = (value: RunTab) =>
    shownOnTab({
      tab: value,
      runs: filterRuns(projectRuns ?? [], { tab: value, query }),
      hidden: quick?.hidden ?? new Set(),
    });
  const pages = useRunPages({ runs: tabRuns(tab), tab, size: pageSize });
  const { ids } = pages;
  const cursorOrRun = view.run ?? cursorId;
  const cursor = runs?.find((run) => run.id === cursorOrRun) ?? null;
  const setProject = (repo: string | null) => {
    changeView({ project: repo });
  };
  const missing = missingProject({
    view,
    runs: projectRuns,
    onAll: () => {
      setProject(null);
    },
  });
  const blocked = runs === null && (connection === 'offline' || connection === 'unauthorized');
  const changeTab = (value: string) => {
    if (isRunTab(value)) {
      changeView({ tab: value });
    }
  };
  const triage = useTriageMode(() => tabRuns('attention'));
  const openRun = (id: string) => {
    setCursorId(id);
    setFollow(true);
    changeView({ run: id }, sheetOpen ? 'replace' : 'push');
  };

  useDashboardShortcuts({
    ids,
    cursor,
    sheetOpen,
    helpOpen,
    triageOpen: triage.ids !== null,
    openTriage: tab === 'attention' ? triage.open : null,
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
    projects: railOrder({ runs: runs ?? [], now, watches: rail.machine.watches, pins: rail.pins }),
    project,
    setProject,
    setHelpOpen,
    announce,
    act: onAct,
    resolve: onResolve,
  });

  return (
    <>
      <main className="mx-auto flex max-w-[120rem] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16">
        <PageNotices health={health} live={live} notifications={notifications} />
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
            {blocked ? <ErrorState /> : null}
            {blocked ? null : <SummaryStrip runs={projectRuns} now={now} choice={summaryWindow} />}
            {blocked ? null : (
              <LimitsLine runs={runs} watches={rail.machine.watches} now={now} onOpen={openRun} />
            )}
            {blocked ? null : <UpNext queues={rail.machine.queues} project={project} now={now} />}
            {blocked ? null : <ProjectOverview project={project} runs={projectRuns ?? []} />}
            <Tabs hidden={blocked} value={tab} onValueChange={changeTab} className="gap-4">
              <RunToolbar
                query={query}
                counts={tabCounts(projectRuns ?? [])}
                onQueryChange={(value) => {
                  changeView({ query: value }, 'replace');
                }}
                searchRef={searchRef}
              >
                <RunFilters projects={projects} view={view} onView={changeView} />
              </RunToolbar>
              {RUN_TABS.map((value) => (
                <TabsContent key={value} value={value} className="flex flex-col gap-4 outline-none">
                  <TabBody
                    tab={value}
                    runs={tabRuns(value)}
                    now={now}
                    onOpen={openRun}
                    onResolve={onResolve}
                    onBulk={onBulk}
                    onTriage={triage.open}
                    onAct={onAct}
                  >
                    <RunsPanel
                      runs={runs}
                      view={view}
                      pages={pages}
                      now={now}
                      cursorId={cursorOrRun}
                      missingProject={missing}
                      batchContext={{
                        ...rail.machine,
                        onAct,
                        quick: value === 'attention' ? quick : null,
                      }}
                      onOpen={openRun}
                      onReset={() => {
                        changeView({ tab: 'all', query: '', project: null, origin: null });
                      }}
                    />
                  </TabBody>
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
        runs={runs ?? []}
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
      <TriageMode triage={triage} runs={runs ?? []} quick={quick} />
      <Toasts toasts={toaster.toasts} onDismiss={toaster.dismiss} />
    </>
  );
};
