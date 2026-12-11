import { render, screen } from '@/test-support/render';

import { AddProject } from './add-project';

describe('AddProject', () => {
  it('lists the steps to add a repo', () => {
    render(<AddProject hasProjects={false} />);

    const steps = screen.getAllByRole('listitem');
    expect(steps[0]).toHaveTextContent('sandwright add <path or url>');
    expect(steps[1]).toHaveTextContent('gh issue edit <number> --add-label agent-ready');
  });

  it('copies the add command', async () => {
    const { user } = render(<AddProject hasProjects={false} />);

    await user.click(screen.getByRole('button', { name: 'Copy the add command' }));

    expect(await navigator.clipboard.readText()).toBe('sandwright add <path or url>');
  });

  it('opens the add dialog on this machine', async () => {
    const { user } = render(<AddProject hasProjects={false} token="t" />);

    await user.click(screen.getByRole('button', { name: 'Add a project…' }));

    expect(await screen.findByLabelText('Folder or GitHub URL')).toBeInTheDocument();
  });

  it('offers only the commands where the page cannot write', () => {
    render(<AddProject hasProjects={false} />);

    expect(screen.queryByRole('button', { name: 'Add a project…' })).not.toBeInTheDocument();
  });

  it('copies the label command', async () => {
    const { user } = render(<AddProject hasProjects={false} />);

    await user.click(screen.getByRole('button', { name: 'Copy the label command' }));

    expect(await navigator.clipboard.readText()).toBe(
      'gh issue edit <number> --add-label agent-ready',
    );
  });

  it('is open when there are no projects', () => {
    render(<AddProject hasProjects={false} />);

    expect(screen.getByText('Add a project').closest('details')).toHaveAttribute('open');
  });

  it('is a closed disclosure once a project exists', () => {
    render(<AddProject hasProjects />);

    expect(screen.getByText('Add a project').closest('details')).not.toHaveAttribute('open');
  });

  it('opens on its summary', async () => {
    const { user } = render(<AddProject hasProjects />);

    await user.click(screen.getByText('Add a project'));

    expect(screen.getByText('Add a project').closest('details')).toHaveAttribute('open');
  });
});
