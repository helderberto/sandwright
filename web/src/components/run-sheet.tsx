import { GitPullRequestIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useRunLog } from '@/hooks/use-run-log';
import { useRunWork } from '@/hooks/use-run-work';
import type { ActOnRun, ResolveRuns } from '@/lib/run-actions';
import { repoName, runTitle } from '@/lib/runs';
import { sentNotes } from '@/lib/sent-notes';
import type { RunNote, RunRecord } from '@/lib/types';

import { LogViewer } from './log-viewer';
import { ResolvedBadge, ResolvedReason } from './resolved-badge';
import { RunActionBar } from './run-action-bar';
import { RunBatch } from './run-batch';
import { RunDeviceHistory } from './run-device-history';
import { RunChanges } from './run-changes';
import { RunDetails } from './run-details';
import { RunFailure } from './run-failure';
import { RunAttempts } from './run-attempts';
import { RunLinks, RunSubject } from './run-links';
import { RunHandoff } from './run-handoff';
import { RunNextNote } from './run-next-note';
import { RunPasses } from './run-passes';
import { RunProposal } from './run-proposal';
import { RunResolve } from './run-resolve';
import { RunReviews } from './run-reviews';
import { RunTimeline } from './run-timeline';
import { RunTries, SupersededBadge } from './run-tries';
import { RunWork } from './run-work';
import { StatusBadge } from './status-badge';

const RunWorkSection = ({ run }: { readonly run: RunRecord }) => {
  const work = useRunWork({ id: run.id, live: run.status === 'running' });
  return <RunWork work={work} />;
};

const RunBody = ({
  run,
  runs,
  notes,
  now,
  follow,
  onFollowChange,
  onResolve,
  onAct,
  onOpen,
}: {
  readonly run: RunRecord;
  readonly runs: readonly RunRecord[];
  readonly notes: readonly RunNote[];
  readonly now: number;
  readonly follow: boolean;
  readonly onFollowChange: (follow: boolean) => void;
  readonly onResolve: ResolveRuns | null;
  readonly onAct: ActOnRun | null;
  readonly onOpen: (id: string) => void;
}) => {
  const log = useRunLog({ id: run.id, live: run.status === 'running' });
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-4 pb-6 sm:px-6">
      <RunActionBar run={run} onAct={onAct} />
      <RunNextNote run={run} notes={notes} now={now} onAct={onAct} />
      <RunFailure run={run} lines={log.lines ?? []} />
      <RunResolve run={run} onResolve={onResolve} />
      <ResolvedReason run={run} className="text-sm" />
      <RunTries run={run} onOpen={onOpen} />
      <RunAttempts run={run} runs={runs} now={now} onOpen={onOpen} />
      <RunLinks run={run} />
      <RunProposal run={run} />
      <RunHandoff run={run} />
      <RunWorkSection run={run} />
      <RunChanges key={run.id} run={run} />
      <RunBatch run={run} now={now} onOpen={onOpen} />
      <RunDeviceHistory run={run} now={now} />
      <RunDetails run={run} now={now} />
      <RunTimeline run={run} now={now} />
      <RunPasses run={run} now={now} />
      <RunReviews run={run} />
      <LogViewer run={run} log={log} follow={follow} onFollowChange={onFollowChange} />
    </div>
  );
};

export const RunSheet = ({
  run,
  runs = [],
  open,
  now,
  follow,
  onFollowChange,
  onClose,
  onResolve = null,
  onAct = null,
  onOpen,
}: {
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
}) => (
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
            {run.prUrl === null ? null : (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-6 rounded-full px-2.5 text-xs"
              >
                <a href={run.prUrl} target="_blank" rel="noreferrer">
                  <GitPullRequestIcon className="size-3.5" aria-hidden="true" />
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
        <RunBody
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
      </SheetContent>
    )}
  </Sheet>
);
