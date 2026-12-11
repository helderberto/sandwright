import { shortRunId } from '#/shared';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { Landing } from '@/lib/landing';
import { repoName } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { CopyButton } from './copy-button';
import { PrLanding } from './pr-landing';

export interface PrColumnProps {
  readonly landing: Landing | null;
}

export const PrColumn = ({ landing }: PrColumnProps) =>
  landing === null || landing.kind === 'waiting' ? null : <PrLanding landing={landing} />;

export interface ShortIdProps {
  readonly id: string;
}

export const ShortId = ({ id }: ShortIdProps) => {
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

export interface MetaProps {
  readonly run: RunRecord;
}

export const Meta = ({ run }: MetaProps) => (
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
