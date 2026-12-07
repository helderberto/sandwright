import { CopyCheckIcon } from 'lucide-react';

import { formatRelative } from '@/lib/format';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { Row } from './detail-row';
import { STATUS_STYLES } from './status';
import { StatusMark } from './status-badge';

const LINK = 'rounded-sm text-primary hover:underline';

export const SupersededBadge = ({
  run,
  className,
}: {
  readonly run: RunRecord;
  readonly className?: string;
}) =>
  run.triage.supersededBy === null ? null : (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground',
        className,
      )}
    >
      <CopyCheckIcon className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
      Superseded
    </span>
  );

const earlierText = (count: number): string => `${count} earlier ${count === 1 ? 'try' : 'tries'}`;

export const EarlierTries = ({
  run,
  className,
}: {
  readonly run: RunRecord;
  readonly className?: string;
}) =>
  run.triage.earlier.length === 0 ? null : (
    <p className={cn('text-xs text-muted-foreground tabular-nums', className)}>
      {earlierText(run.triage.earlier.length)}
    </p>
  );

// What replaced the run, and the earlier tries at its task, each opening in the drawer.
export const RunTries = ({
  run,
  now,
  onOpen,
}: {
  readonly run: RunRecord;
  readonly now: number;
  readonly onOpen: (id: string) => void;
}) => {
  const { supersededBy, earlier } = run.triage;
  const runId = supersededBy?.runId ?? null;
  if (supersededBy === null && earlier.length === 0) {
    return null;
  }
  return (
    <dl className="flex flex-col">
      {supersededBy === null ? null : (
        <Row term="Superseded">
          <span className="flex flex-wrap gap-x-3">
            {runId === null ? null : (
              <button
                type="button"
                className={cn(LINK, 'font-mono text-[0.8125rem] break-all')}
                aria-label={`Open ${runId}`}
                onClick={() => {
                  onOpen(runId);
                }}
              >
                {`by ${runId}`}
              </button>
            )}
            {supersededBy.url === null ? null : (
              <a href={supersededBy.url} target="_blank" rel="noreferrer" className={LINK}>
                {runId === null ? 'Closed issue' : 'Pull request'}
              </a>
            )}
          </span>
        </Row>
      )}
      {earlier.length === 0 ? null : (
        <Row term="Earlier tries">
          <ul className="flex flex-col gap-1">
            {earlier.map((attempt) => {
              const { label, text } = STATUS_STYLES[attempt.status];
              const when = formatRelative(attempt.queuedAt, now);
              return (
                <li key={attempt.id}>
                  <button
                    type="button"
                    className={cn(LINK, 'inline-flex items-center gap-1.5 tabular-nums')}
                    aria-label={`Open ${attempt.id}: ${label}, ${when}`}
                    onClick={() => {
                      onOpen(attempt.id);
                    }}
                  >
                    <span className={cn('inline-flex items-center gap-1', text)}>
                      <StatusMark status={attempt.status} still />
                      {label}
                    </span>
                    <span className="text-muted-foreground">{when}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Row>
      )}
    </dl>
  );
};
