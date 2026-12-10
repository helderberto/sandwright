import { type Run } from './runs';

interface RunListProps {
  readonly runs: readonly Run[];
}

export function RunList({ runs }: RunListProps) {
  return (
    <div className="sw-runs">
      {runs.map((run) => (
        <div className="sw-run" data-state={run.state} key={run.title}>
          <i />
          <span>
            <span className="sw-run__title">{run.title}</span>
            <span className="sw-run__branch">{run.branch}</span>
            {run.note ? <span className="sw-run__note">{run.note}</span> : null}
          </span>
          <span>
            <span className={`sw-chip sw-chip--${run.state}`}>{run.status}</span>
            {run.time ? <span className="sw-time"> {run.time}</span> : null}
          </span>
        </div>
      ))}
    </div>
  );
}
