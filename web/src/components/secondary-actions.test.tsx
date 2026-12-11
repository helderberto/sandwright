import { render, screen } from '@/test-support/testing-library';

import { SecondaryActions } from './secondary-actions';

describe('SecondaryActions', () => {
  it('runs the action of the button tapped', async () => {
    const skip = vi.fn();
    const { user } = render(
      <SecondaryActions
        actions={[
          { label: 'Details', onClick: vi.fn() },
          { label: 'Skip', onClick: skip },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Skip' }));

    expect(skip).toHaveBeenCalledTimes(1);
  });
});
