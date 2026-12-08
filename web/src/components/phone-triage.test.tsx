import { render, screen } from '@/test-support/testing-library';
import { TRIAGE_RUNS } from '@/test-support/triage';

import { PhoneTriage } from './phone-triage';

vi.mock('@/hooks/use-runs');

describe('PhoneTriage', () => {
  describe('Rendering', () => {
    it('says so when nothing needs you', () => {
      render(<PhoneTriage runs={[]} canAct onStep={vi.fn()} />);

      expect(screen.getByText('Nothing needs you.')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('skips to the next run, and back to the first after the last', async () => {
      const { user } = render(<PhoneTriage runs={TRIAGE_RUNS} canAct onStep={vi.fn()} />);

      await user.click(screen.getByRole('button', { name: 'Skip' }));
      expect(screen.getByRole('article', { name: 'task-b' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Skip' }));
      await user.click(screen.getByRole('button', { name: 'Skip' }));

      expect(screen.getByRole('article', { name: 'task-a' })).toBeInTheDocument();
    });

    it('holds the resolve with a line for its toast', async () => {
      const onStep = vi.fn();
      const { user } = render(<PhoneTriage runs={TRIAGE_RUNS} canAct onStep={onStep} />);

      await user.click(screen.getByRole('button', { name: 'Resolve' }));

      expect(onStep).toHaveBeenCalledWith({ action: 'resolve', id: 'a' }, 'Resolving task-a.');
    });
  });
});
