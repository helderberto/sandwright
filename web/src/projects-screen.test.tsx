// @vitest-environment jsdom
import { NO_MACHINE } from '@/lib/api';
import { render, screen } from '@/test-support/testing-library';

import { ProjectsScreen } from './projects-screen';

const MACHINE = { ...NO_MACHINE, projects: [] };

describe('ProjectsScreen', () => {
  it('shows the skeleton while the runs load', () => {
    render(<ProjectsScreen loading machine={MACHINE} runs={null} />);

    expect(screen.getByRole('status', { name: 'Loading projects' })).toBeInTheDocument();
  });

  it('shows the skeleton until the machine arrives', () => {
    render(<ProjectsScreen loading={false} machine={NO_MACHINE} runs={[]} />);

    expect(screen.getByRole('status', { name: 'Loading projects' })).toBeInTheDocument();
  });

  it('shows the page once both are in', async () => {
    render(<ProjectsScreen loading={false} machine={MACHINE} runs={[]} />);

    expect(await screen.findByText('No projects configured')).toBeInTheDocument();
  });
});
