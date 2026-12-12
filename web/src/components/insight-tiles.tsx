import { followLink } from '@/hooks/use-page';
import type { InsightValue } from '@/lib/insight-values';
import { insightsUrl, type InsightsQuery } from '@/lib/insights-query';

import { INSIGHTS_TILE, INSIGHTS_TILES } from './insights-layout';

const VALUE = 'h-7.5 text-2xl leading-tight font-semibold tracking-tight tabular-nums';

// Two lines at most, so a detail that wraps on a phone stays in the tile's height.
const DETAIL = 'line-clamp-2 text-xs text-pretty text-muted-foreground';

interface InsightTilesProps {
  readonly values: readonly InsightValue[];
  readonly query: InsightsQuery;
}

// The four numbers for every agent and model. Each opens the runs it counts.
export const InsightTiles = ({ values, query }: InsightTilesProps) => (
  <section aria-label="Totals" className={INSIGHTS_TILES}>
    {values.map(({ metric, label, value, detail }) => (
      <a
        key={metric}
        href={insightsUrl({ ...query, show: metric, agent: null, model: null })}
        onClick={followLink}
        aria-current={query.show === metric && query.agent === null ? 'true' : undefined}
        className={`${INSIGHTS_TILE} outline-offset-[-2px] hover:bg-muted/50 aria-[current]:bg-muted/50`}
      >
        <span className="h-5 text-sm font-medium">{label}</span>
        <span className={VALUE}>{value}</span>
        <span className={DETAIL}>{detail}</span>
      </a>
    ))}
  </section>
);
