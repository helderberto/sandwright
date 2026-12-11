import { shortRunId } from '#/shared';

import { limits, type LimitLevel } from '@/lib/limits';
import type { MachineWatch, RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';
import { SECTION_LABEL } from './section-label';

const LEVEL_TEXT: Record<LimitLevel, string> = {
  none: 'text-muted-foreground',
  ok: 'text-foreground',
  low: 'text-status-queued',
  out: 'text-status-failed',
};

const KIND_LABEL = { batch: 'Batch budget', watch: 'Daily budget' } as const;

interface LimitsLineProps {
  readonly runs: readonly RunRecord[] | null;
  readonly watches: readonly MachineWatch[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
}

// Each running batch's budget and each watch's daily budget, across every project.
export const LimitsLine = ({ runs, watches, now, onOpen }: LimitsLineProps) => {
  const items = runs === null ? [] : limits({ runs, watches, now });
  if (items.length === 0) {
    return null;
  }
  return (
    <section
      aria-label="Limits"
      className="flex flex-col gap-1.5 rounded-xl border bg-surface px-4 py-3 text-sm sm:px-5"
    >
      <h2 className={SECTION_LABEL}>Limits</h2>
      <ul className="flex flex-col gap-1">
        {items.map((limit) => (
          <li
            key={`${limit.kind}-${limit.batchId}`}
            className="flex flex-wrap items-baseline gap-x-2"
          >
            <span className="font-medium">{limit.project}</span>
            <span className="text-xs text-muted-foreground">{KIND_LABEL[limit.kind]}</span>
            <span className={cn('tabular-nums', LEVEL_TEXT[limit.level])}>{limit.text}</span>
            {limit.stopped.map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`Open run ${shortRunId(id)}`}
                className="inline-flex min-h-6 items-center rounded-sm font-mono text-[0.75rem] text-primary hover:underline"
                onClick={() => {
                  onOpen(id);
                }}
              >
                {shortRunId(id)}
              </button>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
};
