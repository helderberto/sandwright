// @vitest-environment jsdom
import { NO_MACHINE } from '@/lib/api';
import { render, screen } from '@/test-support/testing-library';

import { ProjectsPage } from './projects-page';

const MACHINE = {
  ...NO_MACHINE,
  projects: [
    { id: 'id1', repo: '/me/app', state: 'paused' as const, dailyBudgetMs: null, parallel: null },
  ],
};

describe('ProjectsPage', () => {
  it('titles the page, links back to the runs and lists each project', () => {
    render(<ProjectsPage machine={MACHINE} runs={[]} token={null} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Projects' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to runs' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'app' })).toBeInTheDocument();
  });

  it('shows the actions disabled in a read-only session', () => {
    render(<ProjectsPage machine={MACHINE} runs={[]} token={null} />);

    expect(screen.getByRole('button', { name: 'Resume app' })).toBeDisabled();
  });
});
