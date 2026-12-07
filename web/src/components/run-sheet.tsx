import { AlertCircleIcon, GitPullRequestIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useRunWork } from '@/hooks/use-run-work';
import { repoName, runTitle } from '@/lib/runs';
import type { RunRecord } from '@/lib/types';

import { LogViewer } from './log-viewer';
import { ResolvedBadge, ResolvedReason } from './resolved-badge';
import { RunBatch } from './run-batch';
import { RunDetails } from './run-details';
import { RunLinks } from './run-links';
import { RunWork } from './run-work';
import { StatusBadge } from './status-badge';

const RunWorkSection = ({ run }: { readonly run: RunRecord }) => {
  const work = useRunWork({ id: run.id, live: run.status === 'running' });
  return <RunWork work={work} />;
};

export const RunSheet = ({
  run,
  open,
  now,
  follow,
  onFollowChange,
  onClose,
}: {
  readonly run: RunRecord | null;
  readonly open: boolean;
  readonly now: number;
  readonly follow: boolean;
  readonly onFollowChange: (follow: boolean) => void;
  readonly onClose: () => void;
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
            {repoName(run.repo)} · {run.issue === null ? 'brief' : `issue #${run.issue.number}`}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-4 pb-6 sm:px-6">
          {run.error === null ? null : (
            <div
              role="alert"
              className="flex gap-2.5 rounded-lg border border-status-failed/30 bg-status-failed/8 p-3 text-sm text-status-failed"
            >
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <pre className="font-sans break-words whitespace-pre-wrap">{run.error}</pre>
            </div>
          )}
          <ResolvedReason run={run} className="text-sm" />
          <RunLinks run={run} />
          <RunWorkSection run={run} />
          <RunBatch run={run} now={now} />
          <RunDetails run={run} now={now} />
          <LogViewer run={run} follow={follow} onFollowChange={onFollowChange} />
        </div>
      </SheetContent>
    )}
  </Sheet>
);
