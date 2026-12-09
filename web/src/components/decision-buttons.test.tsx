import { disagreementQuestion } from '#/shared';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { DecisionButtons } from './decision-buttons';

const question = disagreementQuestion({ findings: [], replies: [], asked: [] });
const asking = makeRun({ status: 'blocked', error: question, allowedActions: ['continue'] });

describe('DecisionButtons', () => {
  describe('Rendering', () => {
    it('offers the two answers for a review that did not converge', () => {
      render(<DecisionButtons run={asking} onChoose={vi.fn()} />);

      expect(screen.getByRole('button', { name: "Keep the author's approach" })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Do what the reviewer asks' })).toBeEnabled();
    });

    it('offers nothing for an ordinary blocked run', () => {
      const run = { ...asking, error: 'Which color?' };
      render(<DecisionButtons run={run} onChoose={vi.fn()} />);

      expect(screen.queryByRole('button')).toBeNull();
    });

    it('offers nothing when the run cannot be continued', () => {
      render(<DecisionButtons run={{ ...asking, allowedActions: [] }} onChoose={vi.fn()} />);

      expect(screen.queryByRole('button')).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('sends the answer as the note', async () => {
      const onChoose = vi.fn();
      const { user } = render(<DecisionButtons run={asking} onChoose={onChoose} />);

      await user.click(screen.getByRole('button', { name: 'Do what the reviewer asks' }));

      expect(onChoose).toHaveBeenCalledWith('Do what the reviewer asks.');
    });
  });
});
