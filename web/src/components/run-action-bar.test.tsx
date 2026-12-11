import type { RunAction } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunActionBar } from './run-action-bar';

const BUTTONS = ['Stop', 'Stop batch', 'Retry', 'Continue', 'Discard', 'Approve anyway'];

const shown = () => BUTTONS.filter((name) => screen.queryByRole('button', { name }) !== null);

const withActions = (allowedActions: readonly RunAction[]) =>
  makeRun({ id: 'r1', batchId: 'b1', allowedActions });

describe('RunActionBar', () => {
  describe('Rendering', () => {
    it.each([
      [
        ['stop', 'stopBatch'],
        ['Stop', 'Stop batch'],
      ],
      [
        ['continue', 'retry', 'discard', 'resolve'],
        ['Retry', 'Continue', 'Discard'],
      ],
      [
        ['retry', 'discard'],
        ['Retry', 'Discard'],
      ],
      [
        ['continue', 'retry', 'discard', 'approve', 'resolve'],
        ['Retry', 'Continue', 'Discard', 'Approve anyway'],
      ],
      [['unresolve'], []],
    ] as const)('offers only what %j allows', (allowed, buttons) => {
      render(<RunActionBar run={withActions(allowed)} onAct={vi.fn()} />);

      expect(shown()).toEqual(buttons);
    });

    it('offers nothing when the dashboard cannot write, as in LAN mode', () => {
      render(<RunActionBar run={withActions(['stop', 'stopBatch'])} onAct={null} />);

      expect(shown()).toEqual([]);
    });
  });

  describe('User Interactions', () => {
    it.each([
      ['Stop', ['stop'], { action: 'stop', id: 'r1', body: {} }],
      ['Stop batch', ['stopBatch'], { action: 'stopBatch', id: 'b1', body: {} }],
      ['Retry', ['retry'], { action: 'retry', id: 'r1', body: {} }],
      ['Continue', ['continue'], { action: 'continue', id: 'r1', body: {} }],
    ] as const)('%s runs its action', async (name, allowed, request) => {
      const onAct = vi.fn().mockResolvedValue({ ok: true, message: 'ok' });
      const { user } = render(<RunActionBar run={withActions(allowed)} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name }));

      expect(onAct).toHaveBeenCalledWith(request);
    });

    it('disables its buttons while one action is in flight, and frees them after', async () => {
      const answer = Promise.withResolvers<{ ok: true; message: string }>();
      const onAct = vi.fn().mockReturnValue(answer.promise);
      const { user } = render(
        <RunActionBar run={withActions(['retry', 'continue'])} onAct={onAct} />,
      );

      await user.click(screen.getByRole('button', { name: 'Continue' }));

      const busy = screen.getByRole('button', { name: 'Continuing…' });
      expect(busy).toBeDisabled();
      expect(busy).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled();

      answer.resolve({ ok: true, message: 'ok' });

      expect(await screen.findByRole('button', { name: 'Continue' })).toBeEnabled();
      expect(onAct).toHaveBeenCalledTimes(1);
    });

    it('Approve anyway publishes the run once you confirm', async () => {
      const onAct = vi.fn().mockResolvedValue({ ok: true, message: 'ok' });
      const { user } = render(<RunActionBar run={withActions(['approve'])} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name: 'Approve anyway' }));
      expect(onAct).not.toHaveBeenCalled();
      expect(screen.getByText(/Open its pull request as it is/)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Confirm' }));

      expect(onAct).toHaveBeenCalledWith({ action: 'approve', id: 'r1', body: {} });
    });
  });
});
