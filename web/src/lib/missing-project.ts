import { repoName } from '#/run-view';
import type { RunRecord } from './types';
import { toQuery, type ViewState } from './view-state';

export interface MissingProject {
  readonly name: string;
  readonly allHref: string;
  readonly onAll: () => void;
}

// A chosen project with no runs, as a link to all projects. Null otherwise.
export const missingProject = ({
  view,
  runs,
  onAll,
}: {
  readonly view: ViewState;
  readonly runs: readonly RunRecord[] | null;
  readonly onAll: () => void;
}): MissingProject | null =>
  view.project !== null && runs?.length === 0
    ? {
        name: repoName(view.project),
        allHref: `${window.location.pathname}${toQuery({ ...view, project: null })}`,
        onAll,
      }
    : null;
