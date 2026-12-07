import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { RunResolve } from './run-resolve';

const failed = makeRun({ id: 'r1', status: 'failed', allowedActions: ['retry', 'resolve'] });

describe('RunResolve', () => {
  describe('Rendering', () => {
    it('offers nothing for a run that cannot be resolved', () => {
      render(<RunResolve run={makeRun()} onResolve={vi.fn()} />);

      expect(screen.queryByRole('button', { name: 'Resolve' })).toBeNull();
    });

    it('offers nothing when the dashboard cannot write', () => {
      render(<RunResolve run={failed} onResolve={null} />);

      expect(screen.queryByRole('button', { name: 'Resolve' })).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('resolves the run with the reason given', async () => {
      const onResolve = vi.fn().mockResolvedValue(undefined);
      const { user } = render(<RunResolve run={failed} onResolve={onResolve} />);

      await user.type(screen.getByLabelText('Reason (optional)'), 'fixed in 0.10.1');
      await user.click(screen.getByRole('button', { name: 'Resolve' }));

      expect(onResolve).toHaveBeenCalledWith(['r1'], 'fixed in 0.10.1');
    });
  });
});
