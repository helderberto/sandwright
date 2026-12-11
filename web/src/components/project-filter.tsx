import { ChevronDownIcon } from 'lucide-react';

import type { Project } from '#/run-view';

interface ProjectFilterProps {
  readonly projects: readonly Project[];
  readonly value: string | null;
  readonly onChange: (repo: string | null) => void;
}

// Hidden with a single repo, since there is nothing to choose between.
export const ProjectFilter = ({ projects, value, onChange }: ProjectFilterProps) => {
  if (projects.length < 2) {
    return null;
  }
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      Project
      <span className="relative block min-w-0 flex-1 sm:w-44 sm:flex-none">
        <select
          name="project"
          value={value ?? ''}
          className="h-9 w-full min-w-0 appearance-none truncate rounded-md border border-input bg-surface py-1 pr-8 pl-3 text-sm font-normal shadow-xs transition-[border-color,box-shadow] duration-150 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:outline-none"
          onChange={(event) => {
            onChange(event.target.value === '' ? null : event.target.value);
          }}
        >
          <option value="">All projects</option>
          {projects.map((project) => (
            <option key={project.repo} value={project.repo} title={project.repo}>
              {project.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
      </span>
    </label>
  );
};
