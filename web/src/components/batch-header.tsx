import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';

import { COST_LABEL, formatCost, totalCost } from '#/shared';

import { Button } from '@/components/ui/button';
import { batchBudget, batchMode, batchOutcome, batchProgress, watchLine } from '@/lib/batch-header';
import { formatBatchStart } from '@/lib/batch-start';
import { formatTime, timeZoneFor } from '@/lib/display';
import { waitingToLand } from '@/lib/landing';
import type { ActOnRun } from '@/lib/run-actions';
import { isActive, repoName, type Batch } from '#/run-view';
import type { IssueQueue, MachineWatch, RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { BatchNode } from './branch-graph';
import { CopyButton } from './copy-button';
import { useDisplay } from './display-context';
import { ProjectConfirm, type ConfirmRequest } from './project-confirm';

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

const batchSummary = (runs: readonly RunRecord[]): string => {
  const repos = [...new Set(runs.map((run) => repoName(run.repo)))];
  const running = runs.filter((run) => run.status === 'running').length;
  const waiting = waitingToLand(runs);
  const cost = totalCost(runs);
  return [
    plural(runs.length, 'run'),
    repos.length === 1 ? repos[0] : plural(repos.length, 'repo'),
    running > 0 ? `${running} running` : null,
    waiting > 0 ? `${waiting} ${waiting === 1 ? 'waits' : 'wait'} to land` : null,
    runs.some((run) => run.resume !== null) ? 'resumed after restart' : null,
    cost === null ? null : `${formatCost(cost)}, ${COST_LABEL}`,
  ]
    .filter((part) => part !== null)
    .join(' · ');
};

interface ProgressProps {
  readonly runs: readonly RunRecord[];
}

const Progress = ({ runs }: ProgressProps) => {
  const progress = batchProgress(runs);
  return (
    <span className="inline-flex items-center gap-1.5">
      <progress
        aria-label="Batch progress"
        value={progress.finished}
        max={progress.total}
        className="h-1 w-16 overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-status-done [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-status-done"
      />
      <span className="tabular-nums">{progress.text}</span>
    </span>
  );
};

interface StopBatchProps {
  readonly batch: Batch;
  readonly onAct: ActOnRun | null;
}

const StopBatch = ({ batch, onAct }: StopBatchProps) => {
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const live = batch.runs.filter((run) => run.allowedActions.includes('stopBatch')).length;
  if (onAct === null || live === 0) {
    const command = `sandwright stop --batch ${batch.batchId}`;
    return <CopyButton value={command} label={`Copy ${command}`} />;
  }
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => {
          setConfirm({
            question: `Stop batch ${batch.batchId}?`,
            detail: `Its ${live === 1 ? 'live run stops' : `${live} live runs stop`}, and keeps its branch.`,
            label: 'Stop batch',
            onConfirm: () => onAct({ action: 'stopBatch', id: batch.batchId, body: {} }),
          });
        }}
      >
        Stop batch
      </Button>
      <ProjectConfirm
        request={confirm}
        onClose={() => {
          setConfirm(null);
        }}
      />
    </>
  );
};

interface FactsProps {
  readonly parts: readonly (string | null)[];
}

const Facts = ({ parts }: FactsProps) =>
  parts
    .filter((part) => part !== null)
    .map((part) => (
      <span key={part} className="text-xs text-muted-foreground">
        {part}
      </span>
    ));

export interface BatchHeaderProps {
  readonly batch: Batch;
  readonly now: number;
  readonly open: boolean;
  readonly onToggle: () => void;
  // The live watch this batch is, or null.
  readonly watch: MachineWatch | null;
  readonly queues: readonly IssueQueue[];
  // Null when the dashboard can't write, as in LAN mode.
  readonly onAct: ActOnRun | null;
}

// A batch's name and start, then its progress while live or watching, or its outcome when done.
export const BatchHeader = ({
  batch,
  now,
  open,
  onToggle,
  watch,
  queues,
  onAct,
}: BatchHeaderProps) => {
  const { times, utc } = useDisplay();
  const timeZone = timeZoneFor(utc);
  const live = watch !== null || batch.runs.some((run) => isActive(run.status));
  return (
    <h2 className="flex min-h-9 items-center text-sm">
      <BatchNode />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 py-1.5 pl-1">
        <span className="font-semibold">Batch</span>
        <span className="text-xs text-muted-foreground" title={batch.batchId}>
          {formatBatchStart({ iso: batch.queuedAt, now, timeZone })}
        </span>
        <span className="text-xs text-muted-foreground">
          <time
            dateTime={batch.queuedAt}
            title={new Date(batch.queuedAt).toLocaleString([], { timeZone })}
          >
            {formatTime({ iso: batch.queuedAt, now, times, utc })}
          </time>
          {' · '}
          {batchSummary(batch.runs)}
        </span>
        <span className="flex basis-full flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
          {live ? (
            <>
              <Progress runs={batch.runs} />
              <Facts
                parts={[
                  batchBudget({ runs: batch.runs, now }),
                  batchMode(batch.runs),
                  watch === null ? null : watchLine({ watch, queues, now }),
                ]}
              />
            </>
          ) : (
            <span>{batchOutcome(batch.runs)}</span>
          )}
        </span>
      </span>
      {live ? <StopBatch batch={batch} onAct={onAct} /> : null}
      <button
        type="button"
        className="rounded-md p-1 text-muted-foreground hover:bg-accent"
        aria-expanded={open}
        aria-label={`${open ? 'Collapse' : 'Expand'} batch ${batch.batchId}`}
        onClick={onToggle}
      >
        <ChevronDownIcon
          className={cn('size-4 transition-transform', open ? null : '-rotate-90')}
          aria-hidden="true"
        />
      </button>
    </h2>
  );
};
