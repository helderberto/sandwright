import { render, screen } from '@/test-support/render';

import { ProjectsHead } from './projects-head';

describe('ProjectsHead', () => {
  it('names every column, the actions one for screen readers only', () => {
    render(
      <table>
        <ProjectsHead />
      </table>,
    );

    expect(screen.getAllByRole('columnheader')).toHaveLength(7);
    expect(screen.getByText('Actions')).toHaveClass('sr-only');
  });
});
