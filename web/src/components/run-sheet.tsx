import { ExpandIcon } from 'lucide-react';
import { Suspense } from 'react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { followLink, runPagePath } from '@/hooks/use-page';
import type { ActOnRun, ResolveRuns } from '@/lib/run-actions';
import { repoName, runTitle } from '#/run-view';
import { sentNotes } from '@/lib/sent-notes';
import type { RunRecord } from '@/lib/types';

import { Icon } from './icon';
import { LazyRunBody } from './lazy-screens';
import { ResolvedBadge } from './resolved-badge';
import { RunSubject } from './run-links';
import { SupersededBadge } from './run-tries';
import { ListSkeleton } from './states';
import { StatusBadge } from './status-badge';

interface RunSheetProps {
  readonly run: RunRecord | null;
  // Every run, for the notes sent to the run's earlier tries.
  readonly runs?: readonly RunRecord[];
  readonly open: boolean;
  readonly now: number;
  readonly follow: boolean;
  readonly onFollowChange: (follow: boolean) => void;
  readonly onClose: () => void;
  readonly onResolve?: ResolveRuns | null;
  readonly onAct?: ActOnRun | null;
  readonly onOpen: (id: string) => void;
}

const NO_RUNS: readonly RunRecord[] = [];

export const RunSheet = ({
  run,
  runs = NO_RUNS,
  open,
  now,
  follow,
  onFollowChange,
  onClose,
  onResolve = null,
  onAct = null,
  onOpen,
}: RunSheetProps) => (
  <Sheet
    open={open && run !== null}
    onOpenChange={(next) => {
      if (!next) {
        onClose();
      }
    }}
  >
    {run === null ? null : (
      <SheetContent className="gap-0">
        {/* The right of the header stays clear for the close button and a future actions menu. */}
        <SheetHeader className="border-b pt-5 pr-24 pb-4 pl-5 sm:pl-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={run.status} />
            <ResolvedBadge run={run} />
            <SupersededBadge run={run} />
            <Button asChild variant="outline" size="sm" className="h-6 rounded-full px-2.5 text-xs">
              <a href={runPagePath(run.id)} onClick={followLink}>
                <ExpandIcon className="size-3.5" aria-hidden="true" />
                Open run page
              </a>
            </Button>
            {run.prUrl === null ? null : (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-6 rounded-full px-2.5 text-xs"
              >
                <a href={run.prUrl} target="_blank" rel="noreferrer">
                  <Icon name="pull-request" size={14} />
                  Pull request
                </a>
              </Button>
            )}
          </div>
          <SheetTitle className="mt-1">{runTitle(run)}</SheetTitle>
          <SheetDescription>
            {repoName(run.repo)} · <RunSubject run={run} />
          </SheetDescription>
        </SheetHeader>
        <Suspense
          fallback={
            <div className="px-5 py-4 sm:px-6">
              <ListSkeleton label="Loading the run" />
            </div>
          }
        >
          <LazyRunBody
            run={run}
            runs={runs}
            notes={sentNotes({ run, runs })}
            now={now}
            follow={follow}
            onFollowChange={onFollowChange}
            onResolve={onResolve}
            onAct={onAct}
            onOpen={onOpen}
          />
        </Suspense>
      </SheetContent>
    )}
  </Sheet>
);
