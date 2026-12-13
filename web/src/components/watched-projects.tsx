import { useState } from 'react';

import type { ProjectState } from '#/projects';
import { useBusy } from '@/hooks/use-busy';
import { setProjectWatch } from '@/lib/project-watch';
import type { MachineProject } from '@/lib/machine-types';
import { cn } from '@/lib/utils';
import { ActionButton } from './action-button';
import { SECTION_LABEL } from './section-label';

const LABELS: Readonly<Record<ProjectState, string>> = {
  watching: 'watching',
  paused: 'paused',
  'budget spent': 'budget spent for today',
  'not watching': 'not watching',
};

const nameOf = (repo: string) => repo.split('/').filter(Boolean).at(-1) ?? repo;

interface RowProps {
  readonly project: MachineProject;
  readonly token: string | null;
}

const Row = ({ project, token }: RowProps) => {
  // Shown at once after a click, until the next machine check brings the real state.
  const [paused, setPaused] = useState<boolean | null>(null);
  const { track, busy } = useBusy();
  const state: ProjectState = paused === null ? project.state : paused ? 'paused' : 'watching';
  const isPaused = state === 'paused';
  const name = nameOf(project.repo);
  const toggle = async (writeToken: string) => {
    const ok = await track('watch', () =>
      setProjectWatch({
        id: project.id,
        action: isPaused ? 'resume' : 'pause',
        token: writeToken,
      }),
    );
    if (ok === true) {
      setPaused(!isPaused);
    }
  };
  return (
    <li className="flex items-center gap-2 px-2 py-1 text-sm" title={project.repo}>
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <span className="text-xs text-muted-foreground">
        {LABELS[state]}
        {isPaused && project.healthIssue !== undefined ? `, issue #${project.healthIssue}` : ''}
      </span>
      {token === null ? null : (
        <ActionButton
          variant="ghost"
          aria-label={`${isPaused ? 'Resume' : 'Pause'} ${name}`}
          className="h-auto rounded-md px-2 py-0.5 text-xs"
          pending={busy('watch')}
          pendingLabel={isPaused ? 'Resuming…' : 'Pausing…'}
          onClick={() => {
            void toggle(token);
          }}
        >
          {isPaused ? 'Resume' : 'Pause'}
        </ActionButton>
      )}
    </li>
  );
};

interface WatchedProjectsProps {
  readonly projects: readonly MachineProject[];
  readonly token: string | null;
}

// Each project sandwright watch covers. Pausing stops new runs there; running ones go on.
export const WatchedProjects = ({ projects, token }: WatchedProjectsProps) => (
  <section className="flex flex-col gap-1">
    <h2 className={cn('px-2', SECTION_LABEL)}>Watch</h2>
    <ul aria-label="Watched projects" className="flex flex-col">
      {projects.map((project) => (
        <Row key={project.id} project={project} token={token} />
      ))}
    </ul>
  </section>
);
