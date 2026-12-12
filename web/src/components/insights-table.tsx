import { followLink } from '@/hooks/use-page';
import { INSIGHT_LABELS, insightValues } from '@/lib/insight-values';
import { INSIGHT_METRICS, type InsightRow } from '@/lib/insights';
import { insightsUrl, type InsightsQuery } from '@/lib/insights-query';

import { InsightMeter } from './insight-meter';
import { SECTION_LABEL } from './section-label';

const HEAD = 'px-4 py-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground';

interface InsightsTableProps {
  readonly rows: readonly InsightRow[];
  readonly query: InsightsQuery;
}

interface RowCellsProps {
  readonly row: InsightRow;
  readonly query: InsightsQuery;
}

const RowCells = ({ row, query }: RowCellsProps) =>
  insightValues(row).map(({ metric, label, value, rate }) => (
    <td key={metric} className="px-4 text-right">
      <a
        href={insightsUrl({ ...query, show: metric, agent: row.agent, model: row.model })}
        onClick={followLink}
        aria-label={`${label} for ${row.agent} ${row.model}: ${value}`}
        className="inline-flex items-center justify-end gap-2 rounded-sm tabular-nums underline-offset-2 hover:underline"
      >
        <InsightMeter rate={rate} />
        {value}
      </a>
    </td>
  ));

// One row per agent and model; each number opens the runs behind it.
export const InsightsTable = ({ rows, query }: InsightsTableProps) => (
  <div className="overflow-x-auto rounded-xl border bg-surface">
    <table className="w-full text-sm">
      <caption className={`${SECTION_LABEL} px-4 py-3 text-left`}>By agent and model</caption>
      <thead>
        <tr className="h-10 border-t">
          <th scope="col" className={`${HEAD} text-left`}>
            Agent
          </th>
          <th scope="col" className={`${HEAD} text-left`}>
            Model
          </th>
          <th scope="col" className={`${HEAD} text-right`}>
            Runs
          </th>
          {INSIGHT_METRICS.map((metric) => (
            <th key={metric} scope="col" className={`${HEAD} text-right`}>
              {INSIGHT_LABELS[metric]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.agent} ${row.model}`} className="h-12 border-t">
            <th scope="row" className="px-4 text-left font-medium whitespace-nowrap">
              {row.agent}
            </th>
            <td className="px-4 font-mono text-xs whitespace-nowrap">{row.model}</td>
            <td className="px-4 text-right tabular-nums">{row.finished}</td>
            <RowCells row={row} query={query} />
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
