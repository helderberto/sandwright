import type { ResolveRuns } from '@/lib/run-actions';
import type { RunRecord } from '@/lib/types';

import { ResolveForm } from './resolve-form';

interface RunResolveProps {
  readonly run: RunRecord;
  // Null when the dashboard can't write, as in LAN mode.
  readonly onResolve: ResolveRuns | null;
}

// Marks a run that needs attention as handled, from its drawer.
export const RunResolve = ({ run, onResolve }: RunResolveProps) =>
  onResolve === null || !run.allowedActions.includes('resolve') ? null : (
    <section aria-label="Resolve" className="flex flex-col gap-1.5">
      <h3 className="text-sm font-semibold">
        Resolve
        <span className="ml-2 text-xs font-normal text-muted-foreground">
          handled: it leaves Needs attention, and keeps its branch
        </span>
      </h3>
      <ResolveForm label="Resolve" onResolve={(reason) => onResolve([run.id], reason)} />
    </section>
  );
