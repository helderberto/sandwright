import { LayersIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from 'lucide-react';
import { useEffect } from 'react';

import { groupProjects, projectsFrom, railTotals } from '#/run-view';
import { useMediaQuery } from '@/hooks/use-media-query';
import type { Rail } from '@/hooks/use-rail';
import type { RunRecord } from '@/lib/types';
import { readCsrfToken } from '@/lib/run-actions';
import type { ViewState } from '@/lib/view-state';
import { writeRailSeen } from '@/lib/rail-seen';
import { cn } from '@/lib/utils';

import { AddProject } from './add-project';
import { AccessRefusals } from './access-refusals';
import { BatchQueues } from './batch-queues';
import { timeZoneFor } from '@/lib/display';

import { useDisplay } from './display-context';
import { MachineStrip } from './machine-strip';
import type { RailActions } from './project-actions';
import { RAIL_LINK } from './project-card';
import { WatchedProjects } from './watched-projects';
import { GroupList, QuietGroup, type RailHandlers, Section } from './project-sidebar-groups';

export const WIDE_QUERY = '(min-width: 768px)';

interface ProjectSidebarProps {
  readonly runs: readonly RunRecord[];
  readonly rail: Rail;
  readonly writers: Pick<RailActions, 'onAct' | 'onResolve'>;
  readonly value: string | null;
  readonly now: number;
  readonly timeZone?: string;
  readonly onView: (change: Partial<ViewState>) => void;
}

// The control rail: the machine, then every project grouped by what needs you.
// Hidden with a single repo, since there is nothing to choose between, and on narrow screens.
export const ProjectSidebar = ({
  runs,
  rail: { machine, readyIssues, collapsed, toggle, pins, togglePin },
  writers,
  value,
  now,
  timeZone: zone,
  onView,
}: ProjectSidebarProps) => {
  const { utc } = useDisplay();
  const timeZone = zone ?? timeZoneFor(utc);
  const projects = projectsFrom({
    runs,
    now,
    watches: machine.watches,
    ...(timeZone === undefined ? {} : { timeZone }),
  });
  const wide = useMediaQuery(WIDE_QUERY);
  const shown = wide && projects.length >= 2;
  useEffect(() => {
    if (wide && runs.length > 0) {
      writeRailSeen(shown);
    }
  }, [wide, runs.length, shown]);
  if (!shown) {
    return null;
  }
  const handlers: RailHandlers = {
    onChange: (repo) => {
      onView({ project: repo });
    },
    onAttention: (repo) => {
      onView({ project: repo, tab: 'attention' });
    },
    onPin: togglePin,
  };
  const actions = { runs, now, readyIssues, ...writers };
  const rail = { ...handlers, value, collapsed, pins, actions };
  const ToggleIcon = collapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon;
  const totals = railTotals(projects);
  return (
    <nav
      aria-label="Projects"
      className={cn('flex shrink-0 flex-col gap-4', collapsed ? 'w-16' : 'w-72')}
    >
      <div className={cn('flex items-start gap-2', collapsed ? 'flex-col items-center' : '')}>
        {collapsed ? null : (
          <div className="min-w-0 flex-1">
            <MachineStrip
              runs={runs}
              maxAgents={machine.maxAgents}
              usage={machine.usage}
              now={now}
              timeZone={timeZone}
            />
            <BatchQueues queues={machine.batchQueues} />
            <AccessRefusals refusals={machine.refusals ?? []} />
          </div>
        )}
        <button
          type="button"
          aria-label={collapsed ? 'Expand projects' : 'Collapse projects'}
          aria-keyshortcuts="b"
          title={`${collapsed ? 'Expand' : 'Collapse'} projects (b)`}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
          onClick={toggle}
        >
          <ToggleIcon className="size-4" aria-hidden="true" />
        </button>
      </div>
      <a
        href="?"
        aria-current={value === null ? 'page' : undefined}
        aria-label={collapsed ? 'All projects' : undefined}
        className={cn(RAIL_LINK, collapsed ? 'justify-center p-2' : 'flex-col px-3 py-2')}
        onClick={(event) => {
          event.preventDefault();
          handlers.onChange(null);
        }}
      >
        {collapsed ? (
          <LayersIcon className="size-5" aria-hidden="true" />
        ) : (
          <>
            <span className="font-medium">All projects</span>
            {totals === '' ? null : (
              <span className="text-xs text-muted-foreground tabular-nums">{totals}</span>
            )}
          </>
        )}
      </a>
      {groupProjects({ projects, now, pins }).map((group) =>
        group.key === 'quiet' ? (
          <QuietGroup key={group.key} group={group} rail={rail} />
        ) : (
          <Section key={group.key} title={group.title} collapsed={collapsed}>
            <GroupList group={group} rail={rail} />
          </Section>
        ),
      )}
      {collapsed || machine.projects.length === 0 ? null : (
        <WatchedProjects projects={machine.projects} token={readCsrfToken()} />
      )}
      {collapsed ? null : <AddProject hasProjects={projects.length > 0} token={readCsrfToken()} />}
    </nav>
  );
};
