import { formatRelative } from '#/run-view';
import { REVIEW_LABELS, REVIEW_ROUNDS, type ReviewRow, type ReviewState } from '#/run-view';
import { runTitle } from '#/run-view';
import { cn } from '@/lib/utils';

const VERDICT_STYLES: Readonly<Record<ReviewState, string>> = {
  reviewing: 'text-foreground',
  approved: 'text-status-done',
  changes: 'text-status-incomplete',
  notPassed: 'text-status-failed',
};

const HEAD = 'px-3 py-2 text-left text-xs font-medium text-muted-foreground';
const CELL = 'px-3 py-2 align-top';

interface ReviewListProps {
  readonly rows: readonly ReviewRow[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
}

// One row per reviewed run. The title opens its drawer, with the findings and every round.
export const ReviewList = ({ rows, now, onOpen }: ReviewListProps) => (
  <div className="overflow-x-auto rounded-xl border bg-surface">
    <table className="w-full text-sm">
      <thead className="border-b">
        <tr>
          <th className={HEAD}>Run</th>
          <th className={HEAD}>Issue</th>
          <th className={HEAD}>Round</th>
          <th className={HEAD}>Verdict</th>
          <th className={HEAD}>Reviewer</th>
          <th className={HEAD}>Findings</th>
          <th className={HEAD}>When</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ run, state, round, findings, at }) => (
          <tr key={run.id} className="border-b last:border-b-0 hover:bg-muted/50">
            <td className={CELL}>
              <button
                type="button"
                className="rounded-sm text-left font-medium hover:underline"
                onClick={() => {
                  onOpen(run.id);
                }}
              >
                {runTitle(run)}
              </button>
            </td>
            <td className={cn(CELL, 'tabular-nums')}>
              {run.issue === null ? '—' : `#${run.issue.number}`}
            </td>
            <td className={cn(CELL, 'tabular-nums')}>{`${round}/${REVIEW_ROUNDS}`}</td>
            <td className={cn(CELL, VERDICT_STYLES[state])}>{REVIEW_LABELS[state]}</td>
            <td className={cn(CELL, 'font-mono text-xs')}>
              <span>{run.reviewModel ?? run.model}</span>
              <span className="block text-muted-foreground">{run.reviewAgent ?? run.agent}</span>
            </td>
            <td className={cn(CELL, 'tabular-nums')}>{findings}</td>
            <td className={cn(CELL, 'text-muted-foreground')}>{formatRelative(at, now)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
