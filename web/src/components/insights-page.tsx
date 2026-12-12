import { ArrowLeftIcon } from 'lucide-react';

import { useInsightsQuery } from '@/hooks/use-insights-query';
import { useNow } from '@/hooks/use-now';
import { followLink, navigate } from '@/hooks/use-page';
import { insightValues } from '@/lib/insight-values';
import { insightRows, insightRuns, insightStats } from '@/lib/insights';
import { insightsUrl, type InsightsQuery } from '@/lib/insights-query';
import type { RunRecord } from '@/lib/types';
import { repoName } from '#/run-view';

import { EmptyPanel } from './empty-panel';
import { InsightTiles } from './insight-tiles';
import { INSIGHTS_PAGE } from './insights-layout';
import { InsightsSkeleton } from './insights-skeleton';
import { InsightsTable } from './insights-table';
import { RunsBehind } from './runs-behind';

interface ProjectFilterProps {
  readonly runs: readonly RunRecord[];
  readonly query: InsightsQuery;
}

const ProjectFilter = ({ runs, query }: ProjectFilterProps) => {
  const repos = [...new Set(runs.map((run) => run.repo))].toSorted();
  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Project
      <select
        value={query.project ?? ''}
        onChange={(event) => {
          const project = event.currentTarget.value === '' ? null : event.currentTarget.value;
          navigate(insightsUrl({ project, show: null, agent: null, model: null }));
        }}
        className="h-9 w-56 rounded-md border bg-surface px-2 text-foreground"
      >
        <option value="">All projects</option>
        {repos.map((repo) => (
          <option key={repo} value={repo}>
            {repoName(repo)}
          </option>
        ))}
      </select>
    </label>
  );
};

interface InsightsViewProps {
  readonly runs: readonly RunRecord[];
}

const InsightsView = ({ runs }: InsightsViewProps) => {
  const query = useInsightsQuery();
  const now = useNow(false);
  const counted = insightRuns({ runs, project: query.project, now });
  return (
    <main className={INSIGHTS_PAGE}>
      <a
        href="/"
        onClick={followLink}
        className="inline-flex h-5 w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to runs
      </a>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Insights</h1>
        <ProjectFilter runs={runs} query={query} />
      </div>
      <p className="-mt-3 text-sm text-muted-foreground">
        Finished runs started in the last 7 days
      </p>
      {counted.length === 0 ? (
        <EmptyPanel heading="No finished runs in the last 7 days">
          Numbers show here once a run ends.
        </EmptyPanel>
      ) : (
        <>
          <InsightTiles values={insightValues(insightStats(counted))} query={query} />
          <InsightsTable rows={insightRows(counted)} query={query} />
          {query.show === null ? null : (
            <RunsBehind runs={counted} query={query} metric={query.show} />
          )}
        </>
      )}
    </main>
  );
};

interface InsightsPageProps {
  readonly runs: readonly RunRecord[] | null;
}

// How often runs merge, what a merge costs and how much rework each agent and model needs.
export const InsightsPage = ({ runs }: InsightsPageProps) =>
  runs === null ? <InsightsSkeleton /> : <InsightsView runs={runs} />;
