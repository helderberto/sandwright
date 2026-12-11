import { runAgent } from '#/shared';
import { useState } from 'react';

import { startsCollapsed } from '@/lib/batch-header';
import { landingState } from '@/lib/landing';
import type { ActOnRun } from '@/lib/run-actions';
import type { Batch } from '#/run-view';
import type { QuickActs } from '@/hooks/use-quick-acts';
import type { IssueQueue, MachineWatch, RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { BatchHeader } from './batch-header';
import { useDisplay } from './display-context';
import { rowGrid, RunRow } from './run-row';

// What batch headers and rows need beyond the runs: the live watches, their queues, the writers.
export interface BatchContext {
  readonly watches: readonly MachineWatch[];
  readonly queues: readonly IssueQueue[];
  // Null when the dashboard can't write, as in LAN mode.
  readonly onAct: ActOnRun | null;
  // One-click actions for runs that need attention, on that tab only. Null elsewhere.
  readonly quick?: QuickActs | null;
}

const NONE: readonly RunRecord[] = [];

const NO_BATCH_CONTEXT: BatchContext = { watches: [], queues: [], onAct: null };

interface ColumnHeadsProps {
  readonly showModel: boolean;
}

const ColumnHeads = ({ showModel }: ColumnHeadsProps) => (
  <div
    className={cn(
      'hidden pr-3 pb-2 pl-12 text-xs font-medium text-muted-foreground',
      rowGrid(showModel),
    )}
    aria-hidden="true"
  >
    <span>Run</span>
    <span>Status</span>
    {showModel ? <span>Agent</span> : null}
    <span>Started</span>
    <span className="text-right">Duration</span>
    <span className="text-right">Commits</span>
    <span className="text-center">PR</span>
    <span />
  </div>
);

interface BatchGroupProps {
  readonly batch: Batch;
  readonly now: number;
  readonly cursorId: string | null;
  readonly showModel: boolean;
  readonly onOpen: (id: string) => void;
  readonly batchContext: BatchContext;
}

const BatchGroup = ({ batch, now, cursorId, showModel, onOpen, batchContext }: BatchGroupProps) => {
  const { collapseFinished } = useDisplay();
  const watch =
    batchContext.watches.find((candidate) => candidate.batchId === batch.batchId) ?? null;
  const [collapsed, setCollapsed] = useState(() =>
    startsCollapsed({ runs: batch.runs, now, collapseFinished, watching: watch !== null }),
  );
  // The selected run's batch always shows, so the keyboard never lands on a hidden row.
  const open = !collapsed || batch.runs.some((run) => run.id === cursorId);
  return (
    <section aria-label={`Batch ${batch.batchId}`} className="animate-in fade-in-0 duration-300">
      <BatchHeader
        batch={batch}
        now={now}
        open={open}
        onToggle={() => {
          setCollapsed(open);
        }}
        watch={watch}
        queues={batchContext.queues}
        onAct={batchContext.onAct}
      />
      {open ? (
        <ul>
          {batch.runs.map((run, index) => (
            <RunRow
              key={run.id}
              run={run}
              landing={landingState({ run, batchRuns: batch.runs })}
              now={now}
              last={index === batch.runs.length - 1}
              selected={run.id === cursorId}
              showModel={showModel}
              onOpen={onOpen}
              quick={batchContext.quick ?? null}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
};

interface AttentionGroupProps {
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly cursorId: string | null;
  readonly showModel: boolean;
  readonly onOpen: (id: string) => void;
  readonly batchContext: BatchContext;
}

const AttentionGroup = ({
  runs,
  now,
  cursorId,
  showModel,
  onOpen,
  batchContext,
}: AttentionGroupProps) => (
  <section aria-label="Needs attention" className="animate-in fade-in-0 duration-300">
    <h2 className="flex min-h-9 items-center text-sm">
      <span className="flex w-9 shrink-0 items-center pl-[7px]" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-status-failed" />
      </span>
      <span className="pl-1 font-semibold">Needs attention</span>
      <span className="ml-2 rounded-full bg-status-failed/10 px-2 text-xs font-medium text-status-failed tabular-nums">
        {runs.length}
      </span>
    </h2>
    <ul>
      {runs.map((run, index) => (
        <RunRow
          key={run.id}
          run={run}
          landing={landingState({ run, batchRuns: runs })}
          now={now}
          last={index === runs.length - 1}
          selected={run.id === cursorId}
          showModel={showModel}
          onOpen={onOpen}
          quick={batchContext.quick ?? null}
        />
      ))}
    </ul>
  </section>
);

interface RunListProps {
  // Runs that need you, shown above the batches.
  readonly attention?: readonly RunRecord[];
  readonly batches: readonly Batch[];
  readonly now: number;
  readonly cursorId: string | null;
  readonly onOpen: (id: string) => void;
  readonly batchContext?: BatchContext;
}

export const RunList = ({
  attention = NONE,
  batches,
  now,
  cursorId,
  onOpen,
  batchContext = NO_BATCH_CONTEXT,
}: RunListProps) => {
  const showModel =
    new Set(
      [...attention, ...batches.flatMap((batch) => batch.runs)].map(
        (run) => `${runAgent(run)} ${run.model}`,
      ),
    ).size > 1;
  return (
    <div className="rounded-xl border bg-surface p-2 pt-4 shadow-[0_1px_2px_rgb(30_26_23/0.04)] sm:p-4">
      <ColumnHeads showModel={showModel} />
      <div className="flex flex-col gap-5 compact:gap-2">
        {attention.length === 0 ? null : (
          <AttentionGroup
            runs={attention}
            now={now}
            cursorId={cursorId}
            showModel={showModel}
            onOpen={onOpen}
            batchContext={batchContext}
          />
        )}
        {batches.map((batch) => (
          <BatchGroup
            key={batch.batchId}
            batch={batch}
            now={now}
            cursorId={cursorId}
            showModel={showModel}
            onOpen={onOpen}
            batchContext={batchContext}
          />
        ))}
      </div>
    </div>
  );
};
