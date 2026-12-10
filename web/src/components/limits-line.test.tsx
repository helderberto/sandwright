import { shortRunId } from '#/shared';
import type { MachineWatch, RunBatch, RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/render';

import { LimitsLine } from './limits-line';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NOW = new Date(2026, 11, 7, 12, 0).getTime();
const at = (hour: number) => new Date(2026, 11, 7, hour).toISOString();

const budgeted = (leftMs: number | null): RunBatch => ({
  position: 1,
  size: 1,
  merge: false,
  budgetEndsAt: leftMs === null ? null : new Date(NOW + leftMs).toISOString(),
  budget: leftMs === null ? null : { ms: 2 * HOUR, source: 'flag' },
});

const live = (overrides: Partial<RunRecord> = {}) =>
  makeRun({
    id: 'r1',
    batchId: 'b1',
    repo: '/code/api',
    status: 'running',
    finishedAt: null,
    batch: budgeted(HOUR),
    ...overrides,
  });

const watch: MachineWatch = {
  batchId: 'w1',
  nextCheckAt: null,
  repo: '/code/web',
  dailyBudgetMs: 2 * HOUR,
};

const renderLimits = ({
  runs,
  watches = [],
}: {
  runs: readonly RunRecord[];
  watches?: readonly MachineWatch[];
}) => {
  const onOpen = vi.fn();
  const view = render(<LimitsLine runs={runs} watches={watches} now={NOW} onOpen={onOpen} />);
  return { ...view, onOpen };
};

const limitsRegion = () => screen.getByRole('region', { name: 'Limits' });

describe('LimitsLine', () => {
  describe('Rendering', () => {
    it('shows each running batch with its project and budget left', () => {
      renderLimits({ runs: [live()] });
      const item = within(limitsRegion()).getByRole('listitem');
      expect(item).toHaveTextContent('api');
      expect(item).toHaveTextContent('Batch budget');
      expect(within(item).getByText('1h 00m of 2h 00m left')).not.toHaveClass('text-status-queued');
    });

    it('shows a watch with its daily budget used and left', () => {
      const run = makeRun({ id: 'a', batchId: 'w1', repo: '/code/web', queuedAt: at(9) });
      renderLimits({ runs: [{ ...run, finishedAt: at(10) }], watches: [watch] });
      const item = within(limitsRegion()).getByRole('listitem');
      expect(item).toHaveTextContent('web');
      expect(item).toHaveTextContent('Daily budget');
      expect(item).toHaveTextContent('1h 00m of 2h 00m used today, 1h 00m left');
    });

    it('says a batch without a budget runs until the plan limit', () => {
      renderLimits({ runs: [live({ batch: budgeted(null) })] });
      expect(limitsRegion()).toHaveTextContent('No time limit: runs until your plan limit');
    });

    it('shows a limit nearly out in the queued colour', () => {
      renderLimits({ runs: [live({ batch: budgeted(5 * MINUTE) })] });
      expect(screen.getByText('5m 00s of 2h 00m left')).toHaveClass('text-status-queued');
    });
  });

  describe('User Interactions', () => {
    it('says a budget ran out and opens the runs it stopped', async () => {
      const stopped = live({
        id: 'stopped-1',
        status: 'stopped',
        error: 'Budget exceeded',
        finishedAt: at(11),
        batch: budgeted(-HOUR),
      });
      const { user, onOpen } = renderLimits({ runs: [stopped] });
      expect(screen.getByText('Budget ran out, stopped 1 run')).toHaveClass('text-status-failed');

      await user.click(screen.getByRole('button', { name: `Open run ${shortRunId('stopped-1')}` }));

      expect(onOpen).toHaveBeenCalledWith('stopped-1');
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing without a limit to show', () => {
      renderLimits({ runs: [live({ status: 'done', finishedAt: at(11) })] });
      expect(screen.queryByRole('region', { name: 'Limits' })).not.toBeInTheDocument();
    });

    it('shows nothing while the runs load', () => {
      render(<LimitsLine runs={null} watches={[watch]} now={NOW} onOpen={vi.fn()} />);
      expect(screen.queryByRole('region', { name: 'Limits' })).not.toBeInTheDocument();
    });
  });
});
