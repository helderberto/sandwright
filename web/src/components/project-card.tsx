import { useState, type MouseEvent } from 'react';

import type { ProjectActivity } from '#/run-view';
import { cn } from '@/lib/utils';
import { DEFAULT_VIEW, toQuery } from '@/lib/view-state';

import { OutcomeStrip } from './outcome-strip';
import { PinButton } from './pin-button';
import { ProjectActions, type RailActions } from './project-actions';
import { Pill, PILL, PILLS } from './project-pill';

export const RAIL_LINK =
  'flex min-w-0 rounded-md text-sm transition-colors duration-150 hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground';

const projectHref = (repo: string): string => toQuery({ ...DEFAULT_VIEW, project: repo });

const attentionHref = (repo: string): string =>
  toQuery({ ...DEFAULT_VIEW, project: repo, tab: 'attention' });

const navigate = (go: () => void) => (event: MouseEvent) => {
  event.preventDefault();
  go();
};

// What the collapsed rail counts on a badge: runs needing you, else agents running.
const badgeCount = (project: ProjectActivity): number =>
  project.attention > 0 ? project.attention : project.running;

interface BadgeProps {
  readonly project: ProjectActivity;
}

const Badge = ({ project }: BadgeProps) => (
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

interface CollapsedCardProps {
  readonly project: ProjectActivity;
}

const CollapsedCard = ({ project }: CollapsedCardProps) => {
  const count = badgeCount(project);
  return (
    <span className="relative inline-flex">
      <Badge project={project} />
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 rounded-full bg-foreground px-1 text-xs text-background tabular-nums"
        >
          {count}
        </span>
      ) : null}
    </span>
  );
};

interface ProjectCardProps {
  readonly project: ProjectActivity;
  readonly current: boolean;
  readonly collapsed: boolean;
  readonly actions: RailActions;
  readonly pinned: boolean;
  readonly onChange: (repo: string) => void;
  readonly onAttention: (repo: string) => void;
  readonly onPin: (repo: string) => void;
}

export const ProjectCard = ({
  project,
  current,
  collapsed,
  actions,
  pinned,
  onChange,
  onAttention,
  onPin,
}: ProjectCardProps) => {
  const count = badgeCount(project);
  const needsYou = project.state === 'attention';
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = (event: { preventDefault: () => void }) => {
    if (!collapsed) {
      event.preventDefault();
      setMenuOpen(true);
    }
  };
  return (
    <li className="group relative shrink-0" onContextMenu={openMenu}>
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
        onKeyDown={(event) => {
          if (event.key === '.') {
            openMenu(event);
          }
        }}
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
          className={cn(
            PILL,
            PILLS.attention.className,
            'absolute top-1.5 right-2 h-6 min-w-6 justify-center hover:underline pointer-coarse:h-11',
          )}
          onClick={navigate(() => {
            onAttention(project.repo);
          })}
        >
          {PILLS.attention.label}
        </a>
      ) : null}
      {collapsed ? null : (
        <>
          <span className="absolute right-9 bottom-2">
            <ProjectActions
              project={project}
              actions={actions}
              open={menuOpen}
              onOpenChange={setMenuOpen}
            />
          </span>
          <PinButton
            label={project.label}
            pinned={pinned}
            onClick={() => {
              onPin(project.repo);
            }}
          />
        </>
      )}
    </li>
  );
};
