import { PHASE_LABELS, phaseDetail, quietFor, waitText } from '#/run-view';
import type { RunRecord } from '@/lib/types';

interface RunningProps {
  readonly run: RunRecord;
  readonly now: number;
}

const Running = ({ run, now }: RunningProps) => {
  const detail = phaseDetail(run);
  const quiet = quietFor({ run, now });
  const parts = [
    ...(run.phase === null ? [] : [<span key="phase">{PHASE_LABELS[run.phase]}</span>]),
    ...(detail === null ? [] : [<span key="detail">{detail}</span>]),
    ...(quiet === null
      ? []
      : [
          <span
            key="quiet"
            className={
              quiet.warning ? 'font-medium text-status-incomplete' : 'text-muted-foreground'
            }
          >
            {quiet.text}
          </span>,
        ]),
  ];
  const showActivity = run.phase === 'working' && run.activity !== null;
  if (parts.length === 0 && !showActivity) {
    return null;
  }
  return (
    <>
      <p className="mt-1 text-xs text-foreground tabular-nums">
        {parts.flatMap((part, i) => (i === 0 ? [part] : [' · ', part]))}
      </p>
      {showActivity ? (
        <p className="mt-0.5 truncate font-mono text-[0.75rem] text-muted-foreground">
          {run.activity}
        </p>
      ) : null}
    </>
  );
};

interface RunProgressProps {
  readonly run: RunRecord;
  readonly now: number;
}

// What a running run is doing now, or what a queued one waits for.
export const RunProgress = ({ run, now }: RunProgressProps) => {
  if (run.status === 'running') {
    return <Running run={run} now={now} />;
  }
  const wait = waitText(run);
  return wait === null ? null : <p className="mt-1 text-xs text-status-queued">{wait}</p>;
};
