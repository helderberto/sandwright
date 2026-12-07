import { PauseIcon } from 'lucide-react';

import { planStatus } from '@/lib/plan-limit';
import type { RunRecord } from '@/lib/types';

// The whole machine: agents running against maxAgents, and the plan limit while it pauses runs.
export const MachineStrip = ({
  runs,
  maxAgents,
  timeZone,
}: {
  readonly runs: readonly RunRecord[];
  readonly maxAgents: number | null;
  readonly timeZone?: string;
}) => {
  const running = runs.filter((run) => run.status === 'running').length;
  const plan = planStatus(runs, timeZone);
  return (
    <div className="flex flex-col gap-1.5 rounded-md border bg-surface px-3 py-2 text-xs">
      {maxAgents === null ? (
        <span className="tabular-nums">{`${running} running`}</span>
      ) : (
        <>
          <span className="tabular-nums">{`${running} of ${maxAgents} running`}</span>
          <div
            role="meter"
            aria-label="Agents running"
            aria-valuenow={running}
            aria-valuemin={0}
            aria-valuemax={maxAgents}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-status-running"
              style={{ width: `${Math.min(100, (running / maxAgents) * 100)}%` }}
            />
          </div>
        </>
      )}
      {plan === null ? null : (
        <span className="flex items-center gap-1.5 text-status-queued">
          <PauseIcon className="size-3.5 shrink-0" aria-hidden="true" />
          {plan}
        </span>
      )}
    </div>
  );
};
