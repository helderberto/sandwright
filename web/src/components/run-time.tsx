import { formatDuration, runDuration } from '#/run-view';
import type { RunRecord } from '@/lib/types';

interface RunTimeProps {
  readonly run: RunRecord;
  readonly now: number;
}

// Live elapsed time while running, the final duration once finished.
export const RunTime = ({ run, now }: RunTimeProps) => {
  const duration = runDuration(run, now);
  if (duration === null) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <time dateTime={`PT${Math.max(0, Math.floor(duration / 1000))}S`}>
      {formatDuration(duration)}
    </time>
  );
};
