import type { ReactNode } from 'react';

import { useMediaQuery } from '@/hooks/use-media-query';
import { formatRelative } from '@/lib/format';
import type { ProjectActivity } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { PulseDot } from './status-badge';

export const WIDE_QUERY = '(min-width: 768px)';

const LINK =
  'flex min-w-0 rounded-md text-sm transition-colors duration-150 hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground';

const hrefFor = (repo: string | null): string =>
  repo === null ? '?' : `?project=${encodeURIComponent(repo)}`;

const LiveDot = () => (
  <span role="img" aria-label="Live" className="inline-flex shrink-0">
    <PulseDot />
  </span>
);

const countsOf = (project: ProjectActivity): readonly string[] =>
  [
    { count: project.running, word: 'running' },
    { count: project.queued, word: 'queued' },
    { count: project.attention, word: 'needs attention' },
  ]
    .filter(({ count }) => count > 0)
    .map(({ count, word }) => `${count} ${word}`);

const ProjectLink = ({
  link,
  children,
}: {
  readonly link: {
    readonly repo: string | null;
    readonly current: boolean;
    readonly className: string;
    readonly onChange: (repo: string | null) => void;
  };
  readonly children: ReactNode;
}) => (
  <a
    href={hrefFor(link.repo)}
    title={link.repo ?? undefined}
    aria-current={link.current ? 'page' : undefined}
    className={cn(LINK, link.className)}
    onClick={(event) => {
      event.preventDefault();
      link.onChange(link.repo);
    }}
  >
    {children}
  </a>
);

const Details = ({ project, now }: { readonly project: ProjectActivity; readonly now: number }) => (
  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
    <span className="flex items-center gap-2">
      {project.running > 0 ? <LiveDot /> : null}
      <span className="truncate font-medium">{project.label}</span>
      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
        {formatRelative(project.lastActive, now)}
      </span>
    </span>
    <span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground tabular-nums">
      {countsOf(project).map((count) => (
        <span key={count}>{count}</span>
      ))}
      {project.batch === null ? null : (
        <span>{`${project.batch.finished} of ${project.batch.size} in batch`}</span>
      )}
    </span>
  </span>
);

const Chip = ({ project }: { readonly project: ProjectActivity }) => (
  <span className="flex items-center gap-1.5 whitespace-nowrap">
    {project.running > 0 ? <LiveDot /> : null}
    {project.label}
    {project.attention > 0 ? (
      <span className="text-xs text-status-failed tabular-nums">
        {project.attention}
        <span className="sr-only"> needs attention</span>
      </span>
    ) : null}
  </span>
);

// Hidden with a single repo, since there is nothing to choose between.
export const ProjectSidebar = ({
  projects,
  value,
  now,
  onChange,
}: {
  readonly projects: readonly ProjectActivity[];
  readonly value: string | null;
  readonly now: number;
  readonly onChange: (repo: string | null) => void;
}) => {
  const wide = useMediaQuery(WIDE_QUERY);
  if (projects.length < 2) {
    return null;
  }
  const item = wide ? 'flex-col px-3 py-2' : 'items-center border px-3 py-1.5';
  return (
    <nav aria-label="Projects" className="shrink-0 md:w-60">
      <ul className={cn('flex gap-1', wide ? 'flex-col' : 'overflow-x-auto pb-1')}>
        <li className="shrink-0">
          <ProjectLink link={{ repo: null, current: value === null, className: item, onChange }}>
            All projects
          </ProjectLink>
        </li>
        {projects.map((project) => (
          <li key={project.repo} className="shrink-0">
            <ProjectLink
              link={{
                repo: project.repo,
                current: value === project.repo,
                className: item,
                onChange,
              }}
            >
              {wide ? <Details project={project} now={now} /> : <Chip project={project} />}
            </ProjectLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};
