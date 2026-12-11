import { render, screen } from '@/test-support/render';

import { ProjectSwitcher } from './project-switcher';

const PROJECTS = [
  { value: '/w/corpore', label: 'corpore', needsYou: 3 },
  { value: '/w/site', label: 'site', needsYou: 0 },
];

describe('ProjectSwitcher', () => {
  it('names the project in view', () => {
    render(<ProjectSwitcher projects={PROJECTS} value="/w/site" onPick={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Project: site' })).toHaveTextContent('site');
  });

  it('lists every project with how many runs need you', async () => {
    const { user } = render(<ProjectSwitcher projects={PROJECTS} value={null} onPick={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Project: All projects' }));

    expect(screen.getByRole('button', { name: 'corpore, 3 need you' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'site' })).toBeInTheDocument();
  });

  it('picks a project, or all of them again', async () => {
    const onPick = vi.fn();
    const { user } = render(
      <ProjectSwitcher projects={PROJECTS} value="/w/site" onPick={onPick} />,
    );

    await user.click(screen.getByRole('button', { name: 'Project: site' }));
    await user.click(screen.getByRole('button', { name: 'corpore, 3 need you' }));
    expect(onPick).toHaveBeenLastCalledWith('/w/corpore');

    await user.click(screen.getByRole('button', { name: 'Project: site' }));
    await user.click(screen.getByRole('button', { name: 'All projects' }));
    expect(onPick).toHaveBeenLastCalledWith(null);
  });

  it('shows a lone project too, so adding another is a tap away', () => {
    render(<ProjectSwitcher projects={PROJECTS.slice(0, 1)} value={null} onPick={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Project: All projects' })).toBeInTheDocument();
  });

  it('opens the add dialog from the list on this machine', async () => {
    const { user } = render(
      <ProjectSwitcher projects={PROJECTS} value={null} onPick={vi.fn()} token="t" />,
    );

    await user.click(screen.getByRole('button', { name: 'Project: All projects' }));
    await user.click(screen.getByRole('button', { name: 'Add a project…' }));

    expect(await screen.findByLabelText('Folder or GitHub URL')).toBeInTheDocument();
  });

  it('says where to add a project on a device that cannot', async () => {
    const { user } = render(
      <ProjectSwitcher projects={PROJECTS} value={null} onPick={vi.fn()} token={null} />,
    );

    await user.click(screen.getByRole('button', { name: 'Project: All projects' }));

    expect(screen.getByText(/Add projects from the Mac/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add a project…' })).not.toBeInTheDocument();
  });
});
