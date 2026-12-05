import type { ReactNode } from 'react';

import { formatDuration, runDuration } from '@/lib/format';
import type { RunRecord } from '@/lib/types';

import { CopyButton } from './copy-button';

const STAMP: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
};

const When = ({ iso }: { readonly iso: string | null }) =>
  iso === null ? (
    <span className="text-muted-foreground">—</span>
  ) : (
    <time dateTime={iso} className="tabular-nums">
      {new Date(iso).toLocaleString(undefined, STAMP)}
    </time>
  );

const Row = ({ term, children }: { readonly term: string; readonly children: ReactNode }) => (
  <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 py-1.5">
    <dt className="text-xs text-muted-foreground">{term}</dt>
    <dd className="min-w-0 text-sm">{children}</dd>
  </div>
);

const Path = ({ value, copy }: { readonly value: string; readonly copy: string }) => (
  <span className="flex min-w-0 items-center gap-1">
    <span className="font-mono text-[0.8125rem] break-all">{value}</span>
    <CopyButton value={value} label={copy} className="-my-1 size-6 shrink-0" />
  </span>
);

export const RunDetails = ({ run, now }: { readonly run: RunRecord; readonly now: number }) => {
  const duration = runDuration(run, now);
  return (
    <dl className="flex flex-col">
      <Row term="Branch">
        <Path value={run.branch} copy="Copy branch" />
      </Row>
      <Row term="Repo">
        <Path value={run.repo} copy="Copy repo path" />
      </Row>
      {run.brief === '' ? null : (
        <Row term="Brief">
          <Path value={run.brief} copy="Copy brief path" />
        </Row>
      )}
      <Row term="Log file">
        <Path value={run.logPath} copy="Copy log path" />
      </Row>
      <div className="mt-2 grid border-t pt-2 sm:grid-cols-2 sm:gap-x-6">
        <div>
          <Row term="Model">{run.model}</Row>
          <Row term="Sandbox">
            {run.sandbox}, {run.maxIterations} iterations max
          </Row>
          <Row term="Commits">
            <span className="tabular-nums">{run.commits ?? '—'}</span>
          </Row>
          <Row term="Process">
            <span className="font-mono text-[0.8125rem] tabular-nums">{run.pid}</span>
          </Row>
        </div>
        <div>
          <Row term="Queued">
            <When iso={run.queuedAt} />
          </Row>
          <Row term="Started">
            <When iso={run.startedAt} />
          </Row>
          <Row term="Finished">
            <When iso={run.finishedAt} />
          </Row>
          <Row term={run.status === 'running' ? 'Elapsed' : 'Duration'}>
            <span className="tabular-nums">
              {duration === null ? '—' : formatDuration(duration)}
            </span>
          </Row>
        </div>
      </div>
    </dl>
  );
};
