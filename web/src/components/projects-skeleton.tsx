import { Skeleton } from '@/components/ui/skeleton';

import { BackLink, Status } from './detail-skeletons';
import { ProjectsHead } from './projects-head';
import {
  HEADINGS,
  PROJECT_ROW,
  PROJECTS_FRAME,
  PROJECTS_PAGE,
  PROJECTS_TABLE,
} from './projects-layout';

const PROJECT_ROWS = [0, 1, 2, 3];

// The projects page before its data: the same table, headings and rows of the real height.
export const ProjectsSkeleton = () => (
  <main aria-busy="true" className={PROJECTS_PAGE}>
    <Status label="Loading projects" />
    <BackLink />
    <Skeleton data-skeleton="title" className="h-7 w-28" />
    <div className={PROJECTS_FRAME}>
      <table className={PROJECTS_TABLE}>
        <ProjectsHead />
        <tbody aria-hidden="true">
          {PROJECT_ROWS.map((row) => (
            <tr key={row} className={PROJECT_ROW}>
              {HEADINGS.map((heading) => (
                <td key={heading} className="px-3 py-2">
                  <Skeleton className="h-4 w-full max-w-28" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </main>
);
