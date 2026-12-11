import { useState, type ReactNode } from 'react';

import { type ProjectGroup } from '#/run-view';
import { cn } from '@/lib/utils';

import type { RailActions } from './project-actions';
import { ProjectCard } from './project-card';
import { SECTION_LABEL } from './section-label';

export interface RailHandlers {
  readonly onChange: (repo: string | null) => void;
  readonly onAttention: (repo: string) => void;
  readonly onPin: (repo: string) => void;
}

export interface RailView extends RailHandlers {
  readonly value: string | null;
  readonly collapsed: boolean;
  readonly pins: readonly string[];
  readonly actions: RailActions;
}

export interface GroupListProps {
  readonly group: ProjectGroup;
  readonly rail: RailView;
}

export const GroupList = ({ group, rail }: GroupListProps) => (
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

export interface SectionProps {
  readonly title: ReactNode;
  readonly collapsed: boolean;
  readonly children: ReactNode;
}

export const Section = ({ title, collapsed, children }: SectionProps) => (
  <section className="flex flex-col gap-1">
    {collapsed ? null : <h2 className={cn('px-2', SECTION_LABEL)}>{title}</h2>}
    {children}
  </section>
);

export interface QuietGroupProps {
  readonly group: ProjectGroup;
  readonly rail: RailView;
}

export const QuietGroup = ({ group, rail }: QuietGroupProps) => {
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
