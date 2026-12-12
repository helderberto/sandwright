import type { RunRecord } from '@/lib/types';

interface RunSwitchesProps {
  readonly run: RunRecord;
}

// Each handover along the run's fallback chain: which agent took over, from which pass, and why.
export const RunSwitches = ({ run }: RunSwitchesProps) => {
  const switches = run.switches ?? [];
  if (switches.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="run-switches-title">
      <h3 id="run-switches-title" className="mb-1 text-xs text-muted-foreground">
        Agent switches
      </h3>
      <ol className="flex flex-col gap-1">
        {switches.map((handover) => (
          <li key={handover.at} className="text-sm">
            <span className="font-medium">
              {handover.from} → {handover.to}
            </span>{' '}
            <span className="text-muted-foreground">
              from pass {handover.afterPass + 1} · {handover.reason}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
};
