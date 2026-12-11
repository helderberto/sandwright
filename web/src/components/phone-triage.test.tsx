import { disagreementQuestion } from '#/shared';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';
import { TRIAGE_RUNS } from '@/test-support/triage';

import { PhoneTriage } from './phone-triage';

vi.mock('@/hooks/use-runs');

describe('PhoneTriage', () => {
  describe('Rendering', () => {
    it('says so when nothing needs you', () => {
      render(<PhoneTriage onOpen={vi.fn()} runs={[]} canAct onStep={vi.fn()} />);

      expect(screen.getByText('Nothing needs you.')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('skips to the next run, and back to the first after the last', async () => {
      const { user } = render(
        <PhoneTriage onOpen={vi.fn()} runs={TRIAGE_RUNS} canAct onStep={vi.fn()} />,
      );

      await user.click(screen.getByRole('button', { name: 'Skip' }));
      expect(screen.getByRole('article', { name: 'task-b' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Skip' }));
      await user.click(screen.getByRole('button', { name: 'Skip' }));

      expect(screen.getByRole('article', { name: 'task-a' })).toBeInTheDocument();
    });

    it('answers a review that did not converge with one tap', async () => {
      const onStep = vi.fn();
      const run = makeRun({
        id: 'd',
        status: 'blocked',
        error: disagreementQuestion({ findings: [], replies: [], asked: [] }),
        allowedActions: ['continue', 'resolve'],
      });
      const { user } = render(<PhoneTriage onOpen={vi.fn()} runs={[run]} canAct onStep={onStep} />);

      await user.click(screen.getByRole('button', { name: 'Do what the reviewer asks' }));

      expect(onStep).toHaveBeenCalledWith(
        { action: 'continue', id: 'd', note: 'Do what the reviewer asks.' },
        expect.stringContaining('Continuing'),
      );
    });

    it('offers no answer to a phone that cannot act', () => {
      const run = makeRun({
        status: 'blocked',
        error: disagreementQuestion({ findings: [], replies: [], asked: [] }),
        allowedActions: ['continue'],
      });
      render(<PhoneTriage onOpen={vi.fn()} runs={[run]} canAct={false} onStep={vi.fn()} />);

      expect(screen.queryByRole('button', { name: 'Do what the reviewer asks' })).toBeNull();
    });

    it('holds the resolve with a line for its toast', async () => {
      const onStep = vi.fn();
      const { user } = render(
        <PhoneTriage onOpen={vi.fn()} runs={TRIAGE_RUNS} canAct onStep={onStep} />,
      );

      await user.click(screen.getByRole('button', { name: 'Resolve' }));

      expect(onStep).toHaveBeenCalledWith({ action: 'resolve', id: 'a' }, 'Resolving task-a.');
    });
  });
});
