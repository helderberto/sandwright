import { useRef, useState } from 'react';

import { Header } from '@/components/header';
import { KeyHints } from '@/components/key-hints';
import { ProjectFilter } from '@/components/project-filter';
import { ProjectSidebar } from '@/components/project-sidebar';
import { NotifyPrompt } from '@/components/notify-prompt';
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
import { useNotificationSettings } from '@/hooks/use-notification-settings';
import { useNow } from '@/hooks/use-now';
import { useProjectParam } from '@/hooks/use-project-param';
import { useRunNotifications } from '@/hooks/use-run-notifications';
import { useRuns } from '@/hooks/use-runs';
import { useTheme } from '@/hooks/use-theme';
import { useToasts } from '@/hooks/use-toasts';
import { attentionCount } from '@/lib/notify';
import { createResolve, readCsrfToken } from '@/lib/run-actions';
import { filterByProject, listProjects, projectsFrom } from '@/lib/projects';
import { filterRuns, groupByBatch, isRunTab, RUN_TABS, tabCounts, type RunTab } from '@/lib/runs';

export const App = () => {
  const { runs, connection } = useRuns();
  const health = useHealth();
  const theme = useTheme();
  const notifications = useNotificationSettings();
  const toaster = useToasts();
  const onResolve = createResolve({ token: readCsrfToken(), show: toaster.show });
  const [tab, setTab] = useState<RunTab>('all');
  const [query, setQuery] = useState('');
  const [projectParam, setProject] = useProjectParam();
  const [cursorId, setCursorId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [follow, setFollow] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [message, announce] = useAnnouncement();
  const searchRef = useRef<HTMLInputElement>(null);
  const now = useNow(runs?.some((run) => run.status === 'running') ?? false);
  const projects = listProjects(runs ?? []);
  const project =
    projects.length > 1 && projects.some((option) => option.repo === projectParam)
      ? projectParam
      : null;
  const projectRuns = runs === null ? null : filterByProject(runs, project);
  const batches = groupByBatch(filterRuns(projectRuns ?? [], { tab, query }));
  const ids = batches.flatMap((batch) => batch.runs.map((run) => run.id));
  const cursor = runs?.find((run) => run.id === cursorId) ?? null;
  const blocked = runs === null && (connection === 'offline' || connection === 'unauthorized');
  const changeTab = (value: string) => {
    if (isRunTab(value)) {
      setTab(value);
    }
  };
  const openRun = (id: string) => {
    setCursorId(id);
    setFollow(true);
    setSheetOpen(true);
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
    setHelpOpen,
    announce,
  });

  return (
    <TooltipProvider>
      <Header connection={connection} notifications={notifications} theme={theme} />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16">
        <UpdateBanner health={health} />
        {runs === null ? null : <NotifyPrompt settings={notifications} />}
        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <ProjectSidebar
            projects={projectsFrom(runs ?? [], now)}
            value={project}
            now={now}
            onChange={setProject}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            {blocked ? <ErrorState unauthorized={connection === 'unauthorized'} /> : null}
            {!blocked && runs === null ? <SummarySkeleton /> : null}
            {runs === null ? null : <SummaryStrip runs={projectRuns ?? runs} now={now} />}
            <Tabs hidden={blocked} value={tab} onValueChange={changeTab} className="gap-4">
              <RunToolbar
                query={query}
                counts={tabCounts(projectRuns ?? [])}
                onQueryChange={setQuery}
                searchRef={searchRef}
              >
                <ProjectFilter projects={projects} value={project} onChange={setProject} />
              </RunToolbar>
              {RUN_TABS.map((value) => (
                <TabsContent key={value} value={value} className="flex flex-col gap-4 outline-none">
                  {value === 'attention' ? (
                    <CauseGroups
                      runs={filterRuns(projectRuns ?? [], { tab: value, query })}
                      onOpen={openRun}
                      onResolve={onResolve}
                    />
                  ) : null}
                  {runs === null ? (
                    <ListSkeleton />
                  ) : (
                    <RunsPanel
                      total={runs.length}
                      batches={batches}
                      now={now}
                      cursorId={cursorId}
                      onOpen={openRun}
                      onReset={() => {
                        setTab('all');
                        setQuery('');
                        setProject(null);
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
          setSheetOpen(false);
        }}
        onResolve={onResolve}
      />
      <Toasts toasts={toaster.toasts} onDismiss={toaster.dismiss} />
    </TooltipProvider>
  );
};
