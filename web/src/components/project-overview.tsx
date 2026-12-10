import { isActive, outcomeStrip } from '#/run-view';
import { batchProgress } from '@/lib/batch-header';
import { openBranches } from '@/lib/open-branches';
import type { RunRecord } from '@/lib/types';

import { OutcomeStrip } from './outcome-strip';

const currentBatch = (runs: readonly RunRecord[]): readonly RunRecord[] => {
  const live = runs
    .filter((run) => isActive(run.status))
    .toSorted((a, b) => b.queuedAt.localeCompare(a.queuedAt))[0];
  return live === undefined ? [] : runs.filter((run) => run.batchId === live.batchId);
};

// What heads the list with a project chosen: recent outcomes, the live batch, open branches.
export const ProjectOverview = ({
  project,
  runs,
}: {
  readonly project: string | null;
  // The project's runs.
  readonly runs: readonly RunRecord[];
}) => {
  if (project === null) {
    return null;
  }
  const batch = currentBatch(runs);
  const progress = batchProgress(batch);
  const branches = openBranches(runs);
  return (
    <section
      aria-label="Project overview"
      className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-surface p-3 text-xs text-muted-foreground"
    >
      <OutcomeStrip outcomes={outcomeStrip(runs)} />
      {batch.length === 0 ? null : (
        <span className="inline-flex items-center gap-1.5">
          <progress
            aria-label="Current batch progress"
            value={progress.finished}
            max={progress.total}
            className="h-1 w-16 overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-status-done [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-status-done"
          />
          <span className="tabular-nums">{progress.text}</span>
        </span>
      )}
      {branches.length === 0 ? null : (
        <span className="flex flex-wrap items-center gap-1.5">
          <span>Open branches</span>
          <ul className="flex flex-wrap gap-1.5">
            {branches.map((branch) => (
              <li key={branch} className="rounded bg-muted px-1.5 py-0.5 font-mono">
                {branch}
              </li>
            ))}
          </ul>
        </span>
      )}
    </section>
  );
};
