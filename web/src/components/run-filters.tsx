import { useMediaQuery } from '@/hooks/use-media-query';
import type { Project } from '#/run-view';
import type { ViewState } from '@/lib/view-state';

import { OriginFilter } from './origin-filter';
import { ProjectFilter } from './project-filter';
import { WIDE_QUERY } from './project-sidebar';

interface RunFiltersProps {
  readonly projects: readonly Project[];
  readonly view: ViewState;
  readonly onView: (patch: Partial<ViewState>) => void;
}

// The project rail replaces the project filter on a wide screen.
export const RunFilters = ({ projects, view, onView }: RunFiltersProps) => {
  const wide = useMediaQuery(WIDE_QUERY);
  const known = projects.some((option) => option.repo === view.project) ? view.project : null;
  return (
    <>
      {wide ? null : (
        <ProjectFilter
          projects={projects}
          value={known}
          onChange={(project) => {
            onView({ project });
          }}
        />
      )}
      <OriginFilter
        value={view.origin}
        onChange={(origin) => {
          onView({ origin });
        }}
      />
    </>
  );
};
