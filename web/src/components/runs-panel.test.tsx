import { TooltipProvider } from '@/components/ui/tooltip';
import { makeRun } from '#/test-support';
import type { RunRecord } from '@/lib/types';
import { render, screen } from '@/test-support/render';

import { RunsPanel } from './runs-panel';

const pages = { attention: [], batches: [], ids: [], hidden: 0, showMore: vi.fn() };

const panel = (view: { tab: 'all' | 'attention'; query: string }, attention: RunRecord[] = []) => (
  <RunsPanel
    runs={[makeRun({})]}
    view={view}
    pages={{ ...pages, attention }}
    now={0}
    cursorId={null}
    missingProject={null}
    onOpen={vi.fn()}
    onReset={vi.fn()}
    batchContext={{ watches: [], queues: [], onAct: null }}
  />
);

describe('RunsPanel', () => {
  it('says nothing needs you on an empty Needs attention tab', () => {
    render(panel({ tab: 'attention', query: '' }));

    expect(screen.getByRole('heading', { name: 'Nothing needs you' })).toBeInTheDocument();
  });

  it('says no runs match when a search finds nothing', () => {
    render(panel({ tab: 'attention', query: 'zzz' }));

    expect(screen.getByRole('heading', { name: 'No runs match' })).toBeInTheDocument();
  });

  it('says no runs match on an empty filtered tab', () => {
    render(panel({ tab: 'all', query: '' }));

    expect(screen.getByRole('heading', { name: 'No runs match' })).toBeInTheDocument();
  });

  it('lists the Needs attention section when only it has runs', () => {
    render(
      <TooltipProvider>
        {panel({ tab: 'all', query: '' }, [makeRun({ status: 'failed' })])}
      </TooltipProvider>,
    );

    expect(screen.getByRole('region', { name: 'Needs attention' })).toBeInTheDocument();
  });
});
