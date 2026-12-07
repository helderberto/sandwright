import { EyeIcon, PauseIcon, type LucideIcon } from 'lucide-react';
import type { MouseEvent } from 'react';

import type { ProjectState } from '@/lib/project-card';
import type { ProjectActivity } from '@/lib/projects';
import { cn } from '@/lib/utils';
import { DEFAULT_VIEW, toQuery } from '@/lib/view-state';

import { OutcomeStrip } from './outcome-strip';
import { PinButton } from './pin-button';
import { PulseDot } from './status-badge';

export const RAIL_LINK =
  'flex min-w-0 rounded-md text-sm transition-colors duration-150 hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground';

interface PillStyle {
  readonly label: string;
  readonly className: string;
  readonly icon: LucideIcon | null;
}

const PILLS: Readonly<Record<ProjectState, PillStyle>> = {
  running: {
    label: 'Running',
    className: 'text-status-running bg-status-running/10 border-status-running/25',
    icon: null,
  },
  queued: {
    label: 'Queued',
    className: 'text-status-queued bg-status-queued/10 border-status-queued/25',
    icon: null,
  },
  paused: {
    label: 'Paused',
    className: 'text-status-queued bg-status-queued/10 border-status-queued/25',
    icon: PauseIcon,
  },
  watching: {
    label: 'Watching',
    className: 'text-status-done bg-status-done/10 border-status-done/25',
    icon: EyeIcon,
  },
  attention: {
    label: 'Needs you',
    className: 'text-status-failed bg-status-failed/10 border-status-failed/25',
    icon: null,
  },
  idle: { label: 'Idle', className: 'text-muted-foreground bg-muted border-border', icon: null },
};

const PILL = 'inline-flex h-5 shrink-0 items-center gap-1 rounded-full border px-2 text-xs';

const projectHref = (repo: string): string => toQuery({ ...DEFAULT_VIEW, project: repo });

const attentionHref = (repo: string): string =>
  toQuery({ ...DEFAULT_VIEW, project: repo, tab: 'attention' });

const navigate = (go: () => void) => (event: MouseEvent) => {
  event.preventDefault();
  go();
};

const Pill = ({ state }: { readonly state: ProjectState }) => {
  const pill = PILLS[state];
  const Icon = pill.icon;
  return (
    <span className={cn(PILL, pill.className)}>
      {state === 'running' ? (
        <span role="img" aria-label="Live" className="inline-flex">
          <PulseDot />
        </span>
      ) : null}
      {Icon === null ? null : <Icon className="size-3" aria-hidden="true" />}
      {pill.label}
    </span>
  );
};

// What the collapsed rail counts on a badge: runs needing you, else agents running.
const badgeCount = (project: ProjectActivity): number =>
  project.attention > 0 ? project.attention : project.running;

const Badge = ({ project }: { readonly project: ProjectActivity }) => (
  <span
    aria-hidden="true"
    className={cn(
      'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-xs font-semibold',
      project.badge.color,
    )}
  >
    {project.badge.letters}
  </span>
);

const CollapsedCard = ({ project }: { readonly project: ProjectActivity }) => {
  const count = badgeCount(project);
  return (
    <span className="relative inline-flex">
      <Badge project={project} />
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 rounded-full bg-foreground px-1 text-[0.625rem] text-background tabular-nums"
        >
          {count}
        </span>
      ) : null}
    </span>
  );
};

export const ProjectCard = ({
  project,
  current,
  collapsed,
  pinned,
  onChange,
  onAttention,
  onPin,
}: {
  readonly project: ProjectActivity;
  readonly current: boolean;
  readonly collapsed: boolean;
  readonly pinned: boolean;
  readonly onChange: (repo: string) => void;
  readonly onAttention: (repo: string) => void;
  readonly onPin: (repo: string) => void;
}) => {
  const count = badgeCount(project);
  const needsYou = project.state === 'attention';
  return (
    <li className="group relative shrink-0">
      <a
        href={projectHref(project.repo)}
        title={project.repo}
        aria-current={current ? 'page' : undefined}
        aria-label={
          collapsed
            ? [project.label, PILLS[project.state].label, count > 0 ? String(count) : '']
                .filter((part) => part !== '')
                .join(', ')
            : undefined
        }
        className={cn(RAIL_LINK, collapsed ? 'justify-center p-2' : 'gap-2.5 px-2 py-2')}
        onClick={navigate(() => {
          onChange(project.repo);
        })}
      >
        {collapsed ? (
          <CollapsedCard project={project} />
        ) : (
          <>
            <Badge project={project} />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className={cn('flex items-center gap-2', needsYou ? 'pr-20' : '')}>
                <span className="truncate font-medium">{project.label}</span>
                {needsYou ? null : (
                  <span className="ml-auto">
                    <Pill state={project.state} />
                  </span>
                )}
              </span>
              <span className="truncate text-xs text-muted-foreground tabular-nums">
                {project.line}
              </span>
              <OutcomeStrip outcomes={project.outcomes} />
            </span>
          </>
        )}
      </a>
      {needsYou && !collapsed ? (
        <a
          href={attentionHref(project.repo)}
          aria-label={`Needs you: open ${project.label} on Needs attention`}
          className={cn(PILL, PILLS.attention.className, 'absolute top-2 right-2 hover:underline')}
          onClick={navigate(() => {
            onAttention(project.repo);
          })}
        >
          {PILLS.attention.label}
        </a>
      ) : null}
      {collapsed ? null : (
        <PinButton
          label={project.label}
          pinned={pinned}
          onClick={() => {
            onPin(project.repo);
          }}
        />
      )}
    </li>
  );
};
