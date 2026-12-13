import type { ComponentProps } from 'react';

import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { BatchHeader } from './batch-header';

const now = Date.parse('2026-01-10T12:00:00.000Z');

const runBatch = {
  position: 1,
  size: 2,
  merge: true,
  budgetEndsAt: '2026-01-10T13:12:00.000Z',
  budget: null,
};

const running = [
  makeRun({ id: 'a', status: 'done', batch: runBatch }),
  makeRun({
    id: 'b',
    status: 'running',
    finishedAt: null,
    allowedActions: ['stop', 'stopBatch'],
    batch: { ...runBatch, position: 2 },
  }),
];

const header = (props: Partial<ComponentProps<typeof BatchHeader>> = {}) => (
  <BatchHeader
    batch={{ batchId: 'batch-1', queuedAt: '2026-01-10T10:00:00.000Z', runs: running }}
    now={now}
    open
    onToggle={() => {}}
    watch={null}
    queues={[]}
    onAct={null}
    {...props}
  />
);

describe('BatchHeader', () => {
  describe('Rendering', () => {
    it('shows a running batch with its progress, budget left and what it does when done', () => {
      render(header());

      expect(screen.getByText('1 of 2 done')).toBeDefined();
      expect(screen.getByRole('progressbar', { name: 'Batch progress' })).toHaveAttribute(
        'value',
        '1',
      );
      expect(screen.getByText('1h 12m left')).toBeDefined();
      expect(screen.getByText('merges')).toBeDefined();
    });

    it('says a watch batch watches, and when it last checked', () => {
      render(
        header({
          watch: { batchId: 'batch-1', nextCheckAt: null, repo: '/code/app', dailyBudgetMs: null },
          queues: [
            { repo: '/code/app', checkedAt: '2026-01-10T11:58:00.000Z', ready: [], blocked: [] },
          ],
        }),
      );

      expect(screen.getByText('watching · checked 2m ago')).toBeDefined();
    });

    it('shows an idle watch batch as watching, not finished', () => {
      const runs = [makeRun({ id: 'a', status: 'done', batch: runBatch })];
      render(
        header({
          batch: { batchId: 'batch-1', queuedAt: '2026-01-10T10:00:00.000Z', runs },
          watch: { batchId: 'batch-1', nextCheckAt: null, repo: '/code/app', dailyBudgetMs: null },
          queues: [
            { repo: '/code/app', checkedAt: '2026-01-10T11:58:00.000Z', ready: [], blocked: [] },
          ],
        }),
      );

      expect(screen.getByText('watching · checked 2m ago')).toBeDefined();
      expect(screen.queryByText('1 merged')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Copy sandwright stop --batch batch-1' }),
      ).toBeDefined();
    });

    it('shows a finished batch as its outcome, without progress', () => {
      const runs = [
        makeRun({ id: 'a', status: 'done', batch: runBatch }),
        makeRun({
          id: 'b',
          status: 'failed',
          batch: runBatch,
          triage: { attention: true, needsYou: null, earlier: [], supersededBy: null },
        }),
      ];
      render(header({ batch: { batchId: 'batch-1', queuedAt: '2026-01-10T10:00:00.000Z', runs } }));

      expect(screen.getByText('1 merged · 1 needs attention')).toBeDefined();
      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(screen.queryByRole('button', { name: /Stop batch/ })).toBeNull();
    });
  });

  describe('Cost', () => {
    const pass = {
      number: 1,
      reason: 'first',
      prompt: 'Fix it.',
      startedAt: '2026-01-10T10:00:00.000Z',
      endedAt: null,
    } as const;

    it("shows the batch's estimated cost, summed over its runs", () => {
      const runs = [
        makeRun({ id: 'a', status: 'done', batch: runBatch, passes: [{ ...pass, costUsd: 1 }] }),
        makeRun({ id: 'b', status: 'done', batch: runBatch, passes: [{ ...pass, costUsd: 0.5 }] }),
        makeRun({ id: 'c', status: 'done', batch: runBatch }),
      ];
      render(header({ batch: { batchId: 'batch-1', queuedAt: '2026-01-10T10:00:00.000Z', runs } }));

      expect(screen.getByText(/\$1\.50, estimated, at list price/)).toBeDefined();
    });

    it('shows no cost when no run reported one', () => {
      render(header());

      expect(screen.queryByText(/estimated, at list price/)).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('collapses and expands from the chevron', async () => {
      const onToggle = vi.fn();
      const { user } = render(header({ onToggle }));

      await user.click(screen.getByRole('button', { name: 'Collapse batch batch-1' }));

      expect(onToggle).toHaveBeenCalled();
    });

    it('stops the batch after you confirm', async () => {
      const onAct = vi.fn(() => Promise.resolve({ ok: true as const, message: 'Stopped' }));
      const { user } = render(header({ onAct }));

      await user.click(screen.getByRole('button', { name: 'Stop batch' }));
      await user.click(screen.getByRole('button', { name: 'Stop batch' }));

      expect(onAct).toHaveBeenCalledWith({ action: 'stopBatch', id: 'batch-1', body: {} });
    });
  });

  describe('Edge Cases', () => {
    it('offers the stop command to copy when the dashboard cannot write', () => {
      render(header());

      expect(
        screen.getByRole('button', { name: 'Copy sandwright stop --batch batch-1' }),
      ).toBeDefined();
    });
  });
});
