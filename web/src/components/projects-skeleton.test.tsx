import { render, screen } from '@/test-support/render';

import { PROJECT_ROW } from './projects-layout';
import { ProjectsSkeleton } from './projects-skeleton';

describe('ProjectsSkeleton', () => {
  it('holds the projects table: its column headings, then rows of the same height', () => {
    render(<ProjectsSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading projects' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('columnheader', { name: 'Last 12 runs' })).toBeInTheDocument();
    const rows = screen.getAllByRole('row', { hidden: true }).slice(1);
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(rows.every((row) => row.className.includes(PROJECT_ROW))).toBe(true);
  });
});
