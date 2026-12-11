import { formatDuration } from '#/run-view';
import { PHASE_LABELS } from '#/run-view';
import { timeZoneFor } from '@/lib/display';
import type { RunRecord } from '@/lib/types';

import { useDisplay } from './display-context';

// Each phase lasts until the next begins. The last runs until the run ends, or until now.
const phaseEnd = ({ run, index, now }: { run: RunRecord; index: number; now: number }) => {
  const next = run.timeline[index + 1];
  if (next !== undefined) {
    return Date.parse(next.since);
  }
  return run.finishedAt === null ? now : Date.parse(run.finishedAt);
};

interface RunTimelineProps {
  readonly run: RunRecord;
  readonly now: number;
}

export const RunTimeline = ({ run, now }: RunTimelineProps) => {
  const { utc } = useDisplay();
  const timeZone = timeZoneFor(utc);
  if (run.timeline.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="run-timeline-title">
      <h3 id="run-timeline-title" className="mb-1 text-xs text-muted-foreground">
        Phases
      </h3>
      <ol aria-labelledby="run-timeline-title" className="flex flex-col">
        {run.timeline.map((entry, index) => (
          <li key={entry.since} className="flex items-center gap-1.5 py-1 text-sm">
            <span className="font-medium">{PHASE_LABELS[entry.phase]}</span>
            <time
              dateTime={entry.since}
              title={new Date(entry.since).toLocaleTimeString([], { timeZone })}
              className="ml-auto text-muted-foreground tabular-nums"
            >
              {formatDuration(phaseEnd({ run, index, now }) - Date.parse(entry.since))}
            </time>
          </li>
        ))}
      </ol>
    </section>
  );
};
