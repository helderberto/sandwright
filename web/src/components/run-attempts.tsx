import { taskAttempts } from '@/lib/attempts';
import { formatRelative } from '#/run-view';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { STATUS_STYLES } from './status';
import { StatusMark } from './status-badge';

const LINK = 'rounded-sm text-primary hover:underline';

const commitsText = (commits: number | null): string | null =>
  commits === null ? null : `${commits} ${commits === 1 ? 'commit' : 'commits'}`;

interface SummaryProps {
  readonly attempt: RunRecord;
  readonly now: number;
}

const Summary = ({ attempt, now }: SummaryProps) => {
  const { label, text } = STATUS_STYLES[attempt.status];
  const commits = commitsText(attempt.commits);
  return (
    <>
      <span className={cn('inline-flex items-center gap-1', text)}>
        <StatusMark status={attempt.status} still />
        {label}
      </span>
      <span className="text-muted-foreground">{formatRelative(attempt.queuedAt, now)}</span>
      {commits === null ? null : <span className="text-muted-foreground">{commits}</span>}
    </>
  );
};

const ariaSummary = ({ attempt, now }: { readonly attempt: RunRecord; readonly now: number }) =>
  [
    STATUS_STYLES[attempt.status].label,
    formatRelative(attempt.queuedAt, now),
    commitsText(attempt.commits),
  ]
    .filter((part) => part !== null)
    .join(', ');

interface RunAttemptsProps {
  readonly run: RunRecord;
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
}

// Every run of the run's task, newest first, each opening in the drawer.
export const RunAttempts = ({ run, runs, now, onOpen }: RunAttemptsProps) => {
  const attempts = taskAttempts({ run, runs });
  if (attempts.length < 2) {
    return null;
  }
  return (
    <section aria-labelledby="run-attempts" className="flex flex-col gap-2">
      <h3 id="run-attempts" className="text-xs text-muted-foreground">
        Attempts
      </h3>
      <ul aria-labelledby="run-attempts" className="flex flex-col gap-1 text-sm">
        {attempts.map((attempt) => {
          const current = attempt.id === run.id;
          return (
            <li
              key={attempt.id}
              aria-current={current ? 'true' : undefined}
              className="flex flex-wrap items-center gap-x-3 tabular-nums"
            >
              {current ? (
                <span className="inline-flex items-center gap-1.5">
                  <Summary attempt={attempt} now={now} />
                </span>
              ) : (
                <button
                  type="button"
                  className={cn(LINK, 'inline-flex items-center gap-1.5')}
                  aria-label={`Open ${attempt.id}: ${ariaSummary({ attempt, now })}`}
                  onClick={() => {
                    onOpen(attempt.id);
                  }}
                >
                  <Summary attempt={attempt} now={now} />
                </button>
              )}
              {attempt.prUrl === null ? null : (
                <a
                  href={attempt.prUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={LINK}
                  aria-label={`Pull request of ${attempt.id}`}
                >
                  Pull request
                </a>
              )}
              {current ? <span className="text-xs text-muted-foreground">This run</span> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
