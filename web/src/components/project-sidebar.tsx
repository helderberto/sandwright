import { LayersIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { groupProjects, projectsFrom, railTotals, type ProjectGroup } from '#/run-view';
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
import { ProjectCard, RAIL_LINK } from './project-card';
import { WatchedProjects } from './watched-projects';
import { SECTION_LABEL } from './section-label';

export const WIDE_QUERY = '(min-width: 768px)';

interface RailHandlers {
  readonly onChange: (repo: string | null) => void;
  readonly onAttention: (repo: string) => void;
  readonly onPin: (repo: string) => void;
}

interface RailView extends RailHandlers {
  readonly value: string | null;
  readonly collapsed: boolean;
  readonly pins: readonly string[];
  readonly actions: RailActions;
}

const GroupList = ({ group, rail }: { readonly group: ProjectGroup; readonly rail: RailView }) => (
  <ul aria-label={rail.collapsed ? group.title : undefined} className="flex flex-col gap-1">
    {group.projects.map((project) => (
      <ProjectCard
        key={project.repo}
        project={project}
        current={rail.value === project.repo}
        collapsed={rail.collapsed}
        actions={rail.actions}
        pinned={rail.pins.includes(project.repo)}
        onChange={rail.onChange}
        onAttention={rail.onAttention}
        onPin={rail.onPin}
      />
    ))}
  </ul>
);

const Section = ({
  title,
  collapsed,
  children,
}: {
  readonly title: ReactNode;
  readonly collapsed: boolean;
  readonly children: ReactNode;
}) => (
  <section className="flex flex-col gap-1">
    {collapsed ? null : <h2 className={cn('px-2', SECTION_LABEL)}>{title}</h2>}
    {children}
  </section>
);

const QuietGroup = ({ group, rail }: { readonly group: ProjectGroup; readonly rail: RailView }) => {
  const [open, setOpen] = useState(() =>
    group.projects.some((project) => project.repo === rail.value),
  );
  const label = `${group.title} (${group.projects.length})`;
  return (
    <section className="flex flex-col gap-1">
      <button
        type="button"
        aria-expanded={open}
        aria-label={label}
        className="rounded-md px-2 py-1 text-left text-xs text-muted-foreground hover:bg-muted"
        onClick={() => {
          setOpen((current) => !current);
        }}
      >
        {rail.collapsed ? `+${group.projects.length}` : label}
      </button>
      {open ? <GroupList group={group} rail={rail} /> : null}
    </section>
  );
};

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
}: {
  readonly runs: readonly RunRecord[];
  readonly rail: Rail;
  readonly writers: Pick<RailActions, 'onAct' | 'onResolve'>;
  readonly value: string | null;
  readonly now: number;
  readonly timeZone?: string;
  readonly onView: (change: Partial<ViewState>) => void;
}) => {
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
