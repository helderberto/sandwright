import { formatDuration, runDuration } from '@/lib/format';
import type { RunRecord } from '@/lib/types';

// Live elapsed time while running, the final duration once finished.
export const RunTime = ({ run, now }: { readonly run: RunRecord; readonly now: number }) => {
  const duration = runDuration(run, now);
  if (duration === null) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <time
      dateTime={`PT${Math.max(0, Math.floor(duration / 1000))}S`}
      className={run.status === 'running' ? 'text-status-running' : undefined}
    >
      {formatDuration(duration)}
    </time>
  );
};
