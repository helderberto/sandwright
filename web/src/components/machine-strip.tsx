import { PauseIcon } from 'lucide-react';

import { formatRelative } from '@/lib/format';
import { machineLoad, machineLoadText } from '@/lib/machine-load';
import { planStatus } from '@/lib/plan-limit';
import { isUsageStale, usageText } from '@/lib/plan-usage';
import type { PlanUsage, RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

const UsageLine = ({
  usage,
  now,
  timeZone,
}: {
  readonly usage: PlanUsage;
  readonly now: number;
  readonly timeZone?: string;
}) => {
  const stale = isUsageStale(usage, now);
  return (
    <span
      data-stale={stale}
      className={cn('flex flex-col', stale ? 'text-muted-foreground/60' : 'text-foreground')}
    >
      <span className="tabular-nums">{usageText(usage, timeZone)}</span>
      <span className="text-muted-foreground">as of {formatRelative(usage.recordedAt, now)}</span>
    </span>
  );
};

// The whole machine: agents active against maxAgents, the queue, and the plan limit.
// A pause at the plan limit shows instead of the recorded usage.
export const MachineStrip = ({
  runs,
  maxAgents,
  usage,
  now,
  timeZone,
}: {
  readonly runs: readonly RunRecord[];
  readonly maxAgents: number | null;
  readonly usage: PlanUsage | null;
  readonly now: number;
  readonly timeZone?: string;
}) => {
  const load = machineLoad(runs, maxAgents);
  const plan = planStatus(runs, timeZone);
  return (
    <div className="flex flex-col gap-1.5 text-xs">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            'size-2 shrink-0 rounded-full',
            load.active > 0 ? 'bg-status-running' : 'bg-muted-foreground/40',
          )}
        />
        <span className="tabular-nums">{machineLoadText(load)}</span>
      </div>
      {maxAgents === null ? null : (
        <div
          role="meter"
          aria-label="Agents running"
          aria-valuenow={load.active}
          aria-valuemin={0}
          aria-valuemax={maxAgents}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-status-running"
            style={{ width: `${Math.min(100, (load.active / maxAgents) * 100)}%` }}
          />
        </div>
      )}
      {load.full && load.queued > 0 ? (
        <span className="text-status-queued">Full · queued runs wait for a free agent</span>
      ) : null}
      <span className="text-muted-foreground">Across all projects</span>
      {plan === null ? null : (
        <span className="flex items-center gap-1.5 text-status-queued">
          <PauseIcon className="size-3.5 shrink-0" aria-hidden="true" />
          {plan}
        </span>
      )}
      {plan !== null || usage === null ? null : (
        <UsageLine usage={usage} now={now} timeZone={timeZone} />
      )}
    </div>
  );
};
