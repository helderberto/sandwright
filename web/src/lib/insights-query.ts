import { INSIGHT_METRICS, type InsightMetric } from './insights';

import { INSIGHTS_PATH } from './insights-path';

// What the URL picks: a project, and which number's runs to list, for one agent and model or all.
export interface InsightsQuery {
  readonly project: string | null;
  readonly show: InsightMetric | null;
  readonly agent: string | null;
  readonly model: string | null;
}

const isMetric = (value: string | null): value is InsightMetric =>
  INSIGHT_METRICS.some((metric) => metric === value);

const nonEmpty = (value: string | null): string | null => (value === '' ? null : value);

export const parseInsightsQuery = (search: string): InsightsQuery => {
  const params = new URLSearchParams(search);
  const show = params.get('show');
  return {
    project: nonEmpty(params.get('project')),
    show: isMetric(show) ? show : null,
    agent: nonEmpty(params.get('agent')),
    model: nonEmpty(params.get('model')),
  };
};

export const insightsUrl = (query: InsightsQuery): string => {
  const params = new URLSearchParams(
    Object.entries(query).filter((entry): entry is [string, string] => entry[1] !== null),
  ).toString();
  return params === '' ? INSIGHTS_PATH : `${INSIGHTS_PATH}?${params}`;
};
