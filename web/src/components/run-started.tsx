import { formatRelative } from '#/run-view';
import { formatStamp } from '@/lib/display';
import type { RunRecord } from '@/lib/types';

import { useDisplay } from './display-context';

interface RunStartedProps {
  readonly run: RunRecord;
  readonly now: number;
}

// When a run started: how long ago, and the exact time.
export const RunStarted = ({ run, now }: RunStartedProps) => {
  const { utc } = useDisplay();
  if (run.startedAt === null) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <time dateTime={run.startedAt} className="flex flex-col">
      <span>{formatRelative(run.startedAt, now)}</span>
      <span className="text-xs text-muted-foreground">
        {formatStamp({ iso: run.startedAt, utc })}
      </span>
    </time>
  );
};
