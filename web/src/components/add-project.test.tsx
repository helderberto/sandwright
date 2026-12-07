import { render, screen } from '@/test-support/render';

import { AddProject } from './add-project';

describe('AddProject', () => {
  it('lists the steps to add a repo', () => {
    render(<AddProject />);

    const steps = screen.getAllByRole('listitem');
    expect(steps[0]).toHaveTextContent('cd <repo> && sandwright init');
    expect(steps[1]).toHaveTextContent('gh issue edit <number> --add-label agent-ready');
  });

  it('copies the init command', async () => {
    const { user } = render(<AddProject />);

    await user.click(screen.getByRole('button', { name: 'Copy the init command' }));

    expect(await navigator.clipboard.readText()).toBe('cd <repo> && sandwright init');
  });

  it('copies the label command', async () => {
    const { user } = render(<AddProject />);

    await user.click(screen.getByRole('button', { name: 'Copy the label command' }));

    expect(await navigator.clipboard.readText()).toBe(
      'gh issue edit <number> --add-label agent-ready',
    );
  });
});
