import { disagreementQuestion } from '#/shared';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunNextNote } from './run-next-note';

const failed = makeRun({ id: 'r1', status: 'failed', allowedActions: ['continue', 'retry'] });
const notes = [{ text: 'Use the v2 API', addedAt: '2026-01-10T11:00:00.000Z' }];

describe('RunNextNote', () => {
  describe('Rendering', () => {
    it.each(['done', 'running'] as const)('offers no box for a %s run', (status) => {
      const run = makeRun({ status, allowedActions: status === 'done' ? ['retry'] : ['stop'] });
      render(<RunNextNote run={run} notes={[]} now={0} onAct={vi.fn()} />);

      expect(screen.queryByRole('region', { name: 'For the next pass' })).toBeNull();
    });

    it('offers no box when the dashboard cannot write', () => {
      render(<RunNextNote run={failed} notes={[]} now={0} onAct={null} />);

      expect(screen.queryByRole('region', { name: 'For the next pass' })).toBeNull();
    });

    it('offers a box for a run that can be continued, with the notes already sent', () => {
      render(<RunNextNote run={failed} notes={notes} now={0} onAct={vi.fn()} />);

      const box = screen.getByRole('region', { name: 'For the next pass' });
      expect(box).toHaveTextContent('The next pass reads it once');
      expect(screen.getByRole('list', { name: 'Notes sent' })).toHaveTextContent('Use the v2 API');
    });
  });

  describe('User Interactions', () => {
    it('continues the run with the note', async () => {
      const onAct = vi.fn().mockResolvedValue({ ok: true, message: 'Continuing' });
      const { user } = render(<RunNextNote run={failed} notes={[]} now={0} onAct={onAct} />);

      await user.type(screen.getByLabelText('Note'), '  Skip the migration ');
      await user.click(screen.getByRole('button', { name: 'Continue with note' }));

      expect(onAct).toHaveBeenCalledWith({
        action: 'continue',
        id: 'r1',
        body: { note: 'Skip the migration' },
      });
      expect(screen.getByLabelText('Note')).toHaveValue('');
    });
  });

  describe('A review that did not converge', () => {
    it('continues the run with the answer a button gives', async () => {
      const onAct = vi.fn().mockResolvedValue({ ok: true, message: 'Continuing' });
      const run = makeRun({
        id: 'r1',
        status: 'blocked',
        error: disagreementQuestion({ findings: [], replies: [], asked: [] }),
        allowedActions: ['continue'],
      });
      const { user } = render(<RunNextNote run={run} notes={[]} now={0} onAct={onAct} />);

      await user.click(screen.getByRole('button', { name: "Keep the author's approach" }));

      expect(onAct).toHaveBeenCalledWith({
        action: 'continue',
        id: 'r1',
        body: { note: "Keep the author's approach." },
      });
    });
  });

  describe('Edge Cases', () => {
    it('sends no empty note', () => {
      render(<RunNextNote run={failed} notes={[]} now={0} onAct={vi.fn()} />);

      expect(screen.getByRole('button', { name: 'Continue with note' })).toBeDisabled();
    });

    it('keeps the note when the continue is refused', async () => {
      const onAct = vi.fn().mockResolvedValue({ ok: false, reason: 'Branch is gone' });
      const { user } = render(<RunNextNote run={failed} notes={[]} now={0} onAct={onAct} />);

      await user.type(screen.getByLabelText('Note'), 'Skip the migration');
      await user.click(screen.getByRole('button', { name: 'Continue with note' }));

      expect(screen.getByLabelText('Note')).toHaveValue('Skip the migration');
    });
  });
});
