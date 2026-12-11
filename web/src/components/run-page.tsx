import { ArrowLeftIcon } from 'lucide-react';
import { useState } from 'react';

import { useNow } from '@/hooks/use-now';
import { followLink } from '@/hooks/use-page';
import { usePageWriters } from '@/hooks/use-page-writers';
import { sentNotes } from '@/lib/sent-notes';
import type { RunRecord } from '@/lib/types';
import { repoName, runTitle } from '#/run-view';

import { RunBodySkeleton } from './detail-skeletons';
import { ResolvedBadge } from './resolved-badge';
import { RunBody } from './run-body';
import { RunSubject } from './run-links';
import { StatusBadge } from './status-badge';
import { PendingContext } from './pending-context';
import { Toasts } from './toasts';

interface RunPageProps {
  readonly runs: readonly RunRecord[] | null;
  readonly id: string;
  readonly onOpen: (id: string) => void;
}

// A run on a page of its own: the drawer's content, with a log that fills the page's height.
export const RunPage = ({ runs, id, onOpen }: RunPageProps) => {
  const { toaster, pending, onResolve, onAct } = usePageWriters(runs ?? []);
  const [follow, setFollow] = useState(true);
  const now = useNow(runs?.some((run) => run.status === 'running') ?? false);
  const run = runs?.find((candidate) => candidate.id === id) ?? null;
  return (
    <PendingContext value={pending}>
      <main className="mx-auto flex h-[calc(100dvh-3.5rem)] max-w-page flex-col gap-4 px-4 py-6 sm:px-6">
        <a
          href="/"
          onClick={followLink}
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Back to runs
        </a>
        {runs === null ? <RunBodySkeleton /> : null}
        {runs !== null && run === null ? <p>No run with this id.</p> : null}
        {run === null ? null : (
          <>
            <header className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={run.status} />
                <ResolvedBadge run={run} />
              </div>
              <h1 className="text-xl font-semibold tracking-tight">{runTitle(run)}</h1>
              <p className="text-sm text-muted-foreground">
                {repoName(run.repo)} · <RunSubject run={run} />
              </p>
            </header>
            <h2 className="sr-only">Run details</h2>
            <RunBody
              run={run}
              runs={runs ?? []}
              notes={sentNotes({ run, runs: runs ?? [] })}
              now={now}
              follow={follow}
              onFollowChange={setFollow}
              onResolve={onResolve}
              onAct={onAct}
              onOpen={onOpen}
            />
          </>
        )}
        <Toasts toasts={toaster.toasts} onDismiss={toaster.dismiss} />
      </main>
    </PendingContext>
  );
};
