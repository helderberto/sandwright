import { useState } from 'react';

import { Header } from '@/components/header';
import { RunList } from '@/components/run-list';
import { RunSheet } from '@/components/run-sheet';
import { RunToolbar } from '@/components/run-toolbar';
import { EmptyState, ErrorState, ListSkeleton, NoMatches } from '@/components/states';
import { SummarySkeleton, SummaryStrip } from '@/components/summary-strip';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useNow } from '@/hooks/use-now';
import { useRuns } from '@/hooks/use-runs';
import { filterRuns, groupByBatch, isRunTab, RUN_TABS, tabCounts, type RunTab } from '@/lib/runs';
import type { RunRecord } from '@/lib/types';

const RunsPanel = ({
  runs,
  now,
  tab,
  query,
  onOpen,
  onReset,
}: {
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly tab: RunTab;
  readonly query: string;
  readonly onOpen: (id: string) => void;
  readonly onReset: () => void;
}) => {
  if (runs.length === 0) {
    return <EmptyState />;
  }
  const visible = filterRuns(runs, { tab, query });
  if (visible.length === 0) {
    return <NoMatches onReset={onReset} />;
  }
  return <RunList batches={groupByBatch(visible)} now={now} onOpen={onOpen} />;
};

export const App = () => {
  const { runs, connection } = useRuns();
  const [tab, setTab] = useState<RunTab>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const now = useNow(runs?.some((run) => run.status === 'running') ?? false);
  const selected = runs?.find((run) => run.id === selectedId) ?? null;
  const unreachable = runs === null && connection === 'offline';

  return (
    <TooltipProvider>
      <Header connection={connection} />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {unreachable ? <ErrorState /> : null}
        {!unreachable && runs === null ? <SummarySkeleton /> : null}
        {runs === null ? null : <SummaryStrip runs={runs} now={now} />}
        <Tabs
          hidden={unreachable}
          value={tab}
          onValueChange={(value) => {
            if (isRunTab(value)) {
              setTab(value);
            }
          }}
          className="gap-4"
        >
          <RunToolbar query={query} counts={tabCounts(runs ?? [])} onQueryChange={setQuery} />
          {RUN_TABS.map((value) => (
            <TabsContent key={value} value={value} className="outline-none">
              {runs === null ? <ListSkeleton /> : null}
              {runs === null ? null : (
                <RunsPanel
                  runs={runs}
                  now={now}
                  tab={tab}
                  query={query}
                  onOpen={(id) => {
                    setSelectedId(id);
                    setSheetOpen(true);
                  }}
                  onReset={() => {
                    setTab('all');
                    setQuery('');
                  }}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </main>
      <RunSheet
        run={selected}
        open={sheetOpen}
        now={now}
        onClose={() => {
          setSheetOpen(false);
        }}
      />
    </TooltipProvider>
  );
};
