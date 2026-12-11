import { SearchIcon } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';

import { Input } from '@/components/ui/input';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RUN_TABS, type RunTab } from '#/run-view';

const TAB_LABELS: Readonly<Record<RunTab, string>> = {
  all: 'All',
  running: 'Running',
  finished: 'Finished',
  attention: 'Needs attention',
  reviews: 'Reviews',
};

interface RunToolbarProps {
  readonly query: string;
  readonly counts: Readonly<Record<RunTab, number>>;
  readonly onQueryChange: (query: string) => void;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly children?: ReactNode;
}

// Sits inside the <Tabs> that owns the run list, so each tab controls a real panel.
export const RunToolbar = ({
  query,
  counts,
  onQueryChange,
  searchRef,
  children,
}: RunToolbarProps) => (
  <div className="@container">
    <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center">
      <TabsList
        aria-label="Filter runs by status"
        className="w-full justify-start overflow-x-auto @3xl:w-fit @3xl:shrink-0"
      >
        {RUN_TABS.map((value, index) => (
          <TabsTrigger
            key={value}
            value={value}
            aria-keyshortcuts={String(index + 1)}
            className="flex-1 px-2.5 sm:flex-none sm:px-3"
          >
            {value === 'attention' ? (
              <>
                <span className="sm:hidden">Attention</span>
                <span className="hidden sm:inline">{TAB_LABELS[value]}</span>
              </>
            ) : (
              TAB_LABELS[value]
            )}
            <span className="text-xs text-muted-foreground tabular-nums">{counts[value]}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      <div className="flex min-w-0 flex-col gap-3 @3xl:flex-1 @3xl:flex-row @3xl:items-center @3xl:justify-end">
        {children}
        <label className="relative block min-w-0 @3xl:max-w-md @3xl:flex-1">
          <span className="sr-only">Search runs</span>
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={searchRef}
            type="search"
            name="search"
            aria-keyshortcuts="/"
            value={query}
            placeholder="Search name, branch, repo, issue"
            className="pl-9"
            onChange={(event) => {
              onQueryChange(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                onQueryChange('');
                event.currentTarget.blur();
              }
            }}
          />
        </label>
      </div>
    </div>
  </div>
);
