// Shared by the table and its skeleton, so the page doesn't move when it loads.
export const PROJECTS_PAGE =
  'mx-auto flex w-full max-w-page flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16';

export const PROJECTS_FRAME = 'overflow-x-auto rounded-xl border bg-surface';

export const PROJECTS_TABLE = 'w-full min-w-3xl border-collapse';

export const PROJECT_ROW = 'h-20 border-t';

export const HEADINGS = [
  'Project',
  'State',
  'Last 12 runs',
  'Budget today',
  'Open PRs',
  'Last failure',
  'Actions',
] as const;

export const HEADING_CELL = 'px-3 py-2 text-left text-xs font-medium text-muted-foreground';
