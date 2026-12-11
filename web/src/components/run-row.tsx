import { agentModel, explainError, shortRunId } from '#/shared';
import { AlertCircleIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { attentionLabel, errorExcerpt } from '#/run-view';
import type { QuickActs } from '@/hooks/use-quick-acts';
import type { Landing } from '@/lib/landing';
import { pausedText } from '#/run-view';
import { needsAttention, repoName, runTitle } from '#/run-view';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { BranchNode } from './branch-graph';
import { Overlaps } from './overlaps';
import { StuckChains } from './stuck-chains';
import { CopyButton } from './copy-button';
import { OriginLabel } from './origin-label';
import { LandingNote, PrLanding } from './pr-landing';
import { ResolvedBadge, ResolvedReason } from './resolved-badge';
import { RunProgress } from './run-progress';
import { RunQuickActions } from './run-quick-actions';
import { RunStarted } from './run-started';
import { RunTime } from './run-time';
import { EarlierTries, SupersededBadge } from './run-tries';
import { STATUS_STYLES } from './status';
import { StatusBadge } from './status-badge';

// Run | Status | Model | Started | Duration | Commits | PR | (room for a future actions menu)
export const rowGrid = (showModel: boolean): string =>
  cn(
    'lg:grid lg:items-start lg:gap-x-4',
    showModel
      ? 'lg:grid-cols-[minmax(0,1fr)_8rem_9.5rem_7rem_5.5rem_4.5rem_7.5rem_2rem]'
      : 'lg:grid-cols-[minmax(0,1fr)_8rem_7rem_5.5rem_4.5rem_7.5rem_2rem]',
  );

const PrColumn = ({ landing }: { readonly landing: Landing | null }) =>
  landing === null || landing.kind === 'waiting' ? null : <PrLanding landing={landing} />;

const ShortId = ({ id }: { readonly id: string }) => {
  const short = shortRunId(id);
  return (
    <span className="flex shrink-0 items-center">
      <span className="font-mono text-[0.75rem] text-foreground/80">{short}</span>
      <CopyButton
        value={short}
        label={`Copy run id ${short}`}
        className="-my-1 size-6 opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
      />
    </span>
  );
};

const Meta = ({ run }: { readonly run: RunRecord }) => (
  <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
    <ShortId id={run.id} />
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="shrink-0 rounded-sm" tabIndex={0}>
          {repoName(run.repo)}
        </span>
      </TooltipTrigger>
      <TooltipContent className="font-mono">{run.repo}</TooltipContent>
    </Tooltip>
    <span aria-hidden="true">/</span>
    <span className="truncate font-mono text-[0.75rem] text-foreground/80" title={run.branch}>
      {run.branch}
    </span>
    <CopyButton
      value={run.branch}
      label={`Copy branch ${run.branch}`}
      className="-my-1 size-6 opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
    />
  </div>
);

export const RunRow = ({
  run,
  landing,
  now,
  last,
  selected,
  showModel,
  onOpen,
  quick = null,
}: {
  readonly run: RunRecord;
  readonly landing: Landing | null;
  readonly now: number;
  readonly last: boolean;
  readonly selected: boolean;
  readonly showModel: boolean;
  readonly onOpen: (id: string) => void;
  readonly quick?: QuickActs | null;
}) => {
  const rowRef = useRef<HTMLLIElement>(null);
  const label = attentionLabel(run);

  useEffect(() => {
    if (selected) {
      rowRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [selected]);

  return (
    <li
      ref={rowRef}
      className="group flex scroll-my-14"
      aria-current={selected ? 'true' : undefined}
    >
      <BranchNode status={run.status} last={last} />
      <div
        className={cn(
          'min-w-0 flex-1 cursor-pointer rounded-lg px-3 py-3 compact:py-1.5 transition-[background-color,box-shadow] duration-150 hover:bg-accent/70',
          selected && 'bg-accent/80 shadow-[inset_0_0_0_1.5px_var(--ring)]',
          rowGrid(showModel),
        )}
        onClick={() => {
          onOpen(run.id);
        }}
      >
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <button
                type="button"
                className="line-clamp-2 min-w-0 rounded-sm text-left text-sm leading-5 font-medium hover:underline focus-visible:outline-offset-1"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpen(run.id);
                }}
              >
                {runTitle(run)}
              </button>
              <OriginLabel run={run} />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 lg:hidden">
              <StatusBadge status={run.status} />
              <ResolvedBadge run={run} />
              <SupersededBadge run={run} />
            </div>
          </div>
          <Meta run={run} />
          <ResolvedReason run={run} className="mt-1.5" />
          <EarlierTries run={run} className="mt-1" />
          <RunProgress run={run} now={now} />
          <LandingNote landing={landing} className="mt-1" />
          <StuckChains run={run} />
          <Overlaps run={run} />
          {run.status === 'paused' ? (
            <p className="mt-1 text-xs text-status-queued tabular-nums">{pausedText(run)}</p>
          ) : null}
          {run.error !== null && (run.status !== 'done' || label !== null) ? (
            <p
              className={cn(
                'mt-1.5 flex items-start gap-1.5 text-xs',
                STATUS_STYLES[run.status].text,
              )}
            >
              <AlertCircleIcon className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              <span className="line-clamp-2">
                {label ?? errorExcerpt(explainError({ error: run.error }).title)}
              </span>
            </p>
          ) : null}
          {quick === null || !needsAttention(run) ? null : (
            <RunQuickActions run={run} quick={quick} />
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums lg:hidden">
            <span>{agentModel(run)}</span>
            <RunTime run={run} now={now} />
            {run.commits === null ? null : <span>{run.commits} commits</span>}
            <PrColumn landing={landing} />
          </div>
        </div>
        <div className="hidden flex-col items-start gap-1 lg:flex">
          <StatusBadge status={run.status} />
          <ResolvedBadge run={run} />
          <SupersededBadge run={run} />
        </div>
        {showModel ? (
          <span className="hidden truncate pt-0.5 text-sm text-muted-foreground lg:block">
            {agentModel(run)}
          </span>
        ) : null}
        <span className="hidden pt-0.5 text-sm tabular-nums lg:block">
          <RunStarted run={run} now={now} />
        </span>
        <span className="hidden pt-0.5 text-right text-sm tabular-nums lg:block">
          <RunTime run={run} now={now} />
        </span>
        <span className="hidden pt-0.5 text-right text-sm tabular-nums lg:block">
          {run.commits ?? <span className="text-muted-foreground">—</span>}
        </span>
        <span className="hidden pt-0.5 text-sm lg:flex">
          <PrColumn landing={landing} />
        </span>
        <span className="hidden lg:block" />
      </div>
    </li>
  );
};
