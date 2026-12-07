import type { ActionOutcome } from '@/lib/run-actions';
import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { RunDiscard } from './run-discard';

const run = makeRun({ id: 'r1', status: 'stopped' });

const preview: ActionOutcome = {
  ok: true,
  applied: false,
  commits: ['a1 Add login', 'b2 Fix test'],
  message: 'Would delete branch x, with 2 commits not on main, and its run record.',
};

describe('RunDiscard', () => {
  describe('User Interactions', () => {
    it('first lists the commits that would be lost, deleting nothing', async () => {
      const onAct = vi.fn().mockResolvedValue(preview);
      const { user } = render(<RunDiscard run={run} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name: 'Discard' }));

      const commits = screen.getByRole('list', { name: 'Commits that would be lost' });
      expect(
        within(commits)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(['a1 Add login', 'b2 Fix test']);
      expect(screen.getByText(preview.ok ? preview.message : '')).toBeInTheDocument();
      expect(onAct).toHaveBeenCalledTimes(1);
      expect(onAct).toHaveBeenCalledWith({ action: 'discard', id: 'r1', body: { confirm: false } });
    });

    it('deletes only once the second step is confirmed', async () => {
      const onAct = vi.fn().mockResolvedValue(preview);
      const { user } = render(<RunDiscard run={run} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name: 'Discard' }));
      await user.click(screen.getByRole('button', { name: 'Discard for good' }));

      expect(onAct).toHaveBeenLastCalledWith({
        action: 'discard',
        id: 'r1',
        body: { confirm: true },
      });
    });

    it('goes back without deleting when cancelled', async () => {
      const onAct = vi.fn().mockResolvedValue(preview);
      const { user } = render(<RunDiscard run={run} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name: 'Discard' }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onAct).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('list')).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('says when no commit would be lost', async () => {
      const onAct = vi.fn().mockResolvedValue({ ...preview, commits: [] });
      const { user } = render(<RunDiscard run={run} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name: 'Discard' }));

      expect(screen.getByText('No commit would be lost.')).toBeInTheDocument();
    });

    it('offers no second step when the preview is refused', async () => {
      const onAct = vi.fn().mockResolvedValue({ ok: false, reason: 'r1 is still running.' });
      const { user } = render(<RunDiscard run={run} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name: 'Discard' }));

      expect(screen.queryByRole('button', { name: 'Discard for good' })).toBeNull();
    });
  });
});
