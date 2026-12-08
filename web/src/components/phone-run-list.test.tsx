import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/testing-library';

import { PhoneRunList } from './phone-run-list';

describe('PhoneRunList', () => {
  describe('Rendering', () => {
    it('says so when there are no runs', () => {
      render(<PhoneRunList runs={[]} empty="Nothing is running." onOpen={vi.fn()} />);

      expect(screen.getByText('Nothing is running.')).toBeInTheDocument();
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
