import { useEffect, useRef } from 'react';

import { followLink, runPagePath } from '@/hooks/use-page';
import { INSIGHT_LABELS } from '@/lib/insight-values';
import { agentName, runsBehind, type InsightMetric } from '@/lib/insights';
import { insightsUrl, type InsightsQuery } from '@/lib/insights-query';
import type { RunRecord } from '@/lib/types';

import { StatusBadge } from './status-badge';

interface RunsBehindProps {
  readonly runs: readonly RunRecord[];
  readonly query: InsightsQuery;
  readonly metric: InsightMetric;
}

const runTitle = (run: RunRecord): string =>
  run.issue === null ? run.name : `#${run.issue.number} ${run.issue.title}`;

const ofGroup = (runs: readonly RunRecord[], query: InsightsQuery): readonly RunRecord[] =>
  query.agent === null
    ? runs
    : runs.filter((run) => agentName(run) === query.agent && run.model === query.model);

// The runs a number counts, each opening its own page. Focus moves here when a number opens it.
export const RunsBehind = ({ runs, query, metric }: RunsBehindProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const title = `Runs behind ${INSIGHT_LABELS[metric]}${query.agent === null ? '' : `, ${query.agent} ${query.model ?? ''}`}`;
  const behind = runsBehind({ runs: ofGroup(runs, query), metric });

  useEffect(() => {
    headingRef.current?.focus();
  }, [title]);

  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-base font-semibold">
          {title}
        </h2>
        <a
          href={insightsUrl({ ...query, show: null, agent: null, model: null })}
          onClick={followLink}
          className="text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          Close
        </a>
      </div>
      {behind.length === 0 ? (
        <p className="text-sm text-muted-foreground">No runs</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-xl border bg-surface">
          {behind.map((run) => (
            <li key={run.id}>
              <a
                href={runPagePath(run.id)}
                onClick={followLink}
                className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm hover:bg-muted/50"
              >
                <StatusBadge status={run.status} />
                <span className="min-w-0 flex-1 truncate font-medium">{runTitle(run)}</span>
                <span className="text-xs text-muted-foreground">
                  {`${agentName(run)} · ${run.model}`}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
