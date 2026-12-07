import { CopyCheckIcon } from 'lucide-react';

import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { Row } from './detail-row';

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

// What replaced the run, opening in the drawer.
export const RunTries = ({
  run,
  onOpen,
}: {
  readonly run: RunRecord;
  readonly onOpen: (id: string) => void;
}) => {
  const { supersededBy } = run.triage;
  if (supersededBy === null) {
    return null;
  }
  const { runId, url } = supersededBy;
  return (
    <dl className="flex flex-col">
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
          {url === null ? null : (
            <a href={url} target="_blank" rel="noreferrer" className={LINK}>
              {runId === null ? 'Closed issue' : 'Pull request'}
            </a>
          )}
        </span>
      </Row>
    </dl>
  );
};
