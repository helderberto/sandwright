import { ServerOffIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

import { EmptyPanel } from './empty-panel';

interface PanelProps {
  readonly children: ReactNode;
}

const Panel = ({ children }: PanelProps) => (
  <div className="flex flex-col items-center rounded-xl border border-dashed bg-surface/60 px-6 py-14 text-center animate-in fade-in-0 duration-500">
    {children}
  </div>
);

interface CommandProps {
  readonly children: string;
}

const Command = ({ children }: CommandProps) => (
  <code className="rounded-md border bg-muted px-2 py-1 font-mono text-[0.8125rem] text-foreground">
    {children}
  </code>
);

export const EmptyState = () => (
  <EmptyPanel heading="No runs yet">
    Label an issue <Command>agent-ready</Command>, then run{' '}
    <Command>sandwright run --issues</Command> in its repo, or <Command>sandwright watch</Command>{' '}
    to pick up new ones as they come.
  </EmptyPanel>
);

export const NothingRunning = () => (
  <EmptyPanel heading="Nothing is running">
    Start a batch with <Command>sandwright run --issues</Command>. Queued runs show here once they
    start.
  </EmptyPanel>
);

export const NothingFinished = () => (
  <EmptyPanel heading="Nothing finished yet">
    Runs land here when they merge, stop or fail. Running ones are on the Running tab.
  </EmptyPanel>
);

export const NothingNeedsYou = () => (
  <EmptyPanel heading="Nothing needs you: all clear">
    Every run landed or is still working.
  </EmptyPanel>
);

interface NoMatchesProps {
  readonly onReset: () => void;
}

export const NoMatches = ({ onReset }: NoMatchesProps) => (
  <EmptyPanel
    heading="No runs match"
    action={
      <Button variant="outline" size="sm" onClick={onReset}>
        Clear search and filters
      </Button>
    }
  >
    Try another status or search.
  </EmptyPanel>
);

interface NoProjectRunsProps {
  readonly name: string;
  readonly allHref: string;
  readonly onAll: () => void;
}

export const NoProjectRuns = ({ name, allHref, onAll }: NoProjectRunsProps) => (
  <EmptyPanel
    heading={`No runs in ${name}`}
    action={
      <Button asChild variant="outline" size="sm">
        <a
          href={allHref}
          onClick={(event) => {
            event.preventDefault();
            onAll();
          }}
        >
          All projects
        </a>
      </Button>
    }
  >
    It has no runs from the last seven days.
  </EmptyPanel>
);

export const ErrorState = () => (
  <Panel>
    <ServerOffIcon className="size-8 text-status-failed" aria-hidden="true" />
    <h2 className="mt-4 text-base font-semibold">Can’t reach the dashboard server</h2>
    <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
      The page keeps retrying every few seconds. If the server stopped, start it again from a
      terminal:
    </p>
    <div className="mt-5">
      <Command>sandwright dashboard</Command>
    </div>
  </Panel>
);

interface ListSkeletonProps {
  readonly label?: string;
}

export const ListSkeleton = ({ label = 'Loading runs' }: ListSkeletonProps) => (
  <div className="rounded-xl border bg-surface p-4" role="status" aria-label={label}>
    {[0, 1].map((batch) => (
      <div key={batch} className="mb-5 last:mb-0">
        <Skeleton className="mb-3 h-5 w-56" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4 py-3 pl-12">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
            <Skeleton className="hidden h-4 w-16 sm:block" />
          </div>
        ))}
      </div>
    ))}
  </div>
);

interface ScreenSkeletonProps {
  readonly label: string;
}

// A screen's place while its chunk loads.
export const ScreenSkeleton = ({ label }: ScreenSkeletonProps) => (
  <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
    <ListSkeleton label={label} />
  </main>
);
