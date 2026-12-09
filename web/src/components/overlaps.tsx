import type { RunRecord } from '@/lib/types';

// The files this run changed that another running run changed too.
export const Overlaps = ({ run }: { readonly run: RunRecord }) =>
  run.overlaps === undefined || run.overlaps.length === 0 ? null : (
    <ul className="mt-1 text-xs text-status-queued">
      {run.overlaps.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
