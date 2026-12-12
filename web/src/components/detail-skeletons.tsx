import { Skeleton } from '@/components/ui/skeleton';

import { ProjectsHead } from './projects-head';
import {
  HEADINGS,
  PROJECT_ROW,
  PROJECTS_FRAME,
  PROJECTS_PAGE,
  PROJECTS_TABLE,
} from './projects-layout';

const NARROW_PAGE = 'mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16';
// Settings' own width and tab row, so the page doesn't move when it loads.
const SETTINGS_PAGE =
  'mx-auto flex w-full max-w-page flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16';

const SETTINGS_CARDS = [0, 1, 2, 3, 4, 5, 6];
const REPORT_SECTIONS = [0, 1, 2];
const LINES = [0, 1, 2];
const PROJECT_ROWS = [0, 1, 2, 3];

interface StatusProps {
  readonly label: string;
}

const Status = ({ label }: StatusProps) => (
  <p role="status" aria-label={label} className="sr-only">
    {label}
  </p>
);

const BackLink = () => <Skeleton data-skeleton="back" className="h-5 w-28" />;

// The settings page before its chunk lands: same frame, then a card per group.
export const SettingsSkeleton = () => (
  <main aria-busy="true" className={SETTINGS_PAGE}>
    <Status label="Loading settings" />
    <BackLink />
    <Skeleton data-skeleton="title" className="h-7 w-24" />
    <Skeleton data-skeleton="tabs" className="h-9 w-full rounded-lg" />
    {SETTINGS_CARDS.map((key) => (
      <div
        key={key}
        data-skeleton="card"
        aria-hidden="true"
        className="flex flex-col gap-4 rounded-xl border bg-surface p-4 sm:p-5"
      >
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-9 w-full" />
      </div>
    ))}
  </main>
);

// The report page before its reports load: the latest day with its sections.
export const ReportSkeleton = () => (
  <main aria-busy="true" className={NARROW_PAGE}>
    <Status label="Loading the report" />
    <BackLink />
    <Skeleton data-skeleton="title" className="h-7 w-40" />
    <div aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-64" />
      <div className="flex flex-col gap-4">
        {REPORT_SECTIONS.map((key) => (
          <div key={key} data-skeleton="section" className="flex flex-col gap-1.5">
            <Skeleton className="h-5 w-24" />
            {LINES.map((line) => (
              <Skeleton key={line} className="h-5 w-full max-w-lg" />
            ))}
          </div>
        ))}
      </div>
    </div>
  </main>
);

// The run's header and a log that takes the rest of the page's height.
export const RunBodySkeleton = () => (
  <>
    <Status label="Loading the run" />
    <div data-skeleton="run-header" aria-hidden="true" className="flex flex-col gap-1">
      <Skeleton className="h-6 w-24 rounded-full" />
      <Skeleton className="h-7 w-2/5" />
      <Skeleton className="h-5 w-1/3" />
    </div>
    <Skeleton data-skeleton="log" aria-hidden="true" className="min-h-0 flex-1" />
  </>
);

export const RunPageSkeleton = () => (
  <main
    aria-busy="true"
    className="mx-auto flex h-[calc(100dvh-3.5rem)] max-w-page flex-col gap-4 px-4 py-6 sm:px-6"
  >
    <BackLink />
    <RunBodySkeleton />
  </main>
);

// The phone page: its bar, a card for what needs you, and the tab bar.
export const PhoneSkeleton = () => (
  <div className="flex min-h-dvh flex-col">
    <div
      data-skeleton="phone-bar"
      aria-hidden="true"
      className="sticky top-0 z-40 h-14 bg-shell pt-[env(safe-area-inset-top)]"
    />
    <main aria-busy="true" className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-24">
      <Status label="Loading runs" />
      {[0, 1].map((key) => (
        <Skeleton key={key} data-skeleton="card" aria-hidden="true" className="h-48 rounded-xl" />
      ))}
    </main>
    <div
      data-skeleton="tab-bar"
      aria-hidden="true"
      className="fixed inset-x-0 bottom-0 z-40 h-16 border-t bg-surface pb-[env(safe-area-inset-bottom)]"
    />
  </div>
);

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
