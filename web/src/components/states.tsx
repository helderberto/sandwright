import { LockKeyholeIcon, SearchXIcon, ServerOffIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import mark from '@/assets/mark.svg';
import markDark from '@/assets/mark-dark.svg';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const Panel = ({ children }: { readonly children: ReactNode }) => (
  <div className="flex flex-col items-center rounded-xl border border-dashed bg-surface/60 px-6 py-14 text-center animate-in fade-in-0 duration-500">
    {children}
  </div>
);

const Command = ({ children }: { readonly children: string }) => (
  <code className="rounded-md border bg-muted px-2 py-1 font-mono text-[0.8125rem] text-foreground">
    {children}
  </code>
);

export const EmptyState = () => (
  <Panel>
    <img src={mark} alt="" className="size-14 dark:hidden" width={56} height={56} />
    <img src={markDark} alt="" className="hidden size-14 dark:block" width={56} height={56} />
    <h2 className="mt-5 text-lg font-semibold">No runs yet</h2>
    <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
      Each run is a Claude Code agent working on its own branch. Start a batch from a repo with your
      briefs or GitHub issues and it shows up here as it goes.
    </p>
    <div className="mt-5 flex flex-wrap justify-center gap-2">
      <Command>sandwright run</Command>
      <Command>sandwright run --issues</Command>
    </div>
  </Panel>
);

export const NoMatches = ({ onReset }: { readonly onReset: () => void }) => (
  <Panel>
    <SearchXIcon className="size-8 text-muted-foreground" aria-hidden="true" />
    <h2 className="mt-4 text-base font-semibold">No runs match</h2>
    <p className="mt-1.5 text-sm text-muted-foreground">Try another status or search.</p>
    <Button variant="outline" size="sm" className="mt-4" onClick={onReset}>
      Clear filters
    </Button>
  </Panel>
);

export const NoProjectRuns = ({
  name,
  allHref,
  onAll,
}: {
  readonly name: string;
  readonly allHref: string;
  readonly onAll: () => void;
}) => (
  <Panel>
    <SearchXIcon className="size-8 text-muted-foreground" aria-hidden="true" />
    <h2 className="mt-4 text-base font-semibold">No runs in {name}</h2>
    <p className="mt-1.5 text-sm text-muted-foreground">It has no runs from the last seven days.</p>
    <Button asChild variant="outline" size="sm" className="mt-4">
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
  </Panel>
);

export const ErrorState = ({ unauthorized }: { readonly unauthorized: boolean }) =>
  unauthorized ? (
    <Panel>
      <LockKeyholeIcon className="size-8 text-status-incomplete" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-semibold">
        Open the link sandwright printed in the terminal
      </h2>
      <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
        This dashboard is shared on your network and needs its key. The link from{' '}
        <code className="font-mono text-[0.8125rem]">sandwright dashboard --lan</code> carries it;
        open it once in this browser. The page checks again when you come back to it.
      </p>
    </Panel>
  ) : (
    <Panel>
      <ServerOffIcon className="size-8 text-status-failed" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-semibold">Can’t reach the dashboard server</h2>
      <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
        The page keeps retrying every few seconds. If the server stopped, start it again from a
        terminal:
      </p>
      <div className="mt-5">
        <Command>sandwright dashboard</Command>
      </div>
    </Panel>
  );

export const ListSkeleton = () => (
  <div className="rounded-xl border bg-surface p-4" role="status" aria-label="Loading runs">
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
