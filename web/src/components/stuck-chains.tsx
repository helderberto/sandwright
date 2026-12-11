import type { RunRecord } from '@/lib/types';

interface StuckChainsProps {
  readonly run: RunRecord;
}

// The issues that wait on this run, now that its pull request is stuck.
export const StuckChains = ({ run }: StuckChainsProps) =>
  run.stops === undefined || run.stops.length === 0 ? null : (
    <ul className="mt-1 text-xs text-muted-foreground">
      {run.stops.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
