import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

import { PhoneRunList } from './phone-run-list';

describe('PhoneRunList', () => {
  describe('Rendering', () => {
    it('says so when there are no runs', () => {
      render(<PhoneRunList runs={[]} empty="Nothing is running." onOpen={vi.fn()} />);

      expect(screen.getByText('Nothing is running.')).toBeInTheDocument();
    });

    it('says why a queued run waits', () => {
      const run = makeRun({ id: 'a', status: 'queued', waitingFor: { reason: 'preflight' } });

      render(<PhoneRunList runs={[run]} empty="" onOpen={vi.fn()} />);

      expect(screen.getByText('checking the base branch first')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('opens a run on a tap', async () => {
      const onOpen = vi.fn();
      const { user } = render(
        <PhoneRunList runs={[makeRun({ id: 'a', name: 'task-a' })]} empty="" onOpen={onOpen} />,
      );

      await user.click(screen.getByRole('button', { name: /task-a/ }));

      expect(onOpen).toHaveBeenCalledWith('a');
    });
  });
});
