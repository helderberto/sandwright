import { DEFAULT_VIEW } from '@/lib/view-state';
import { render, screen } from '@/test-support/render';

import { RunFilters } from './run-filters';

const projects = [
  { repo: '/code/api', label: 'api' },
  { repo: '/code/web', label: 'web' },
];

const screenWide = (matches: boolean) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
};

describe('RunFilters', () => {
  it('shows the project and origin filters on a narrow screen', () => {
    screenWide(false);
    render(<RunFilters projects={projects} view={DEFAULT_VIEW} onView={() => {}} />);

    expect(screen.getByLabelText('Project')).toBeInTheDocument();
    expect(screen.getByLabelText('Origin')).toBeInTheDocument();
  });

  it('leaves the project to the rail on a wide screen', () => {
    screenWide(true);
    render(<RunFilters projects={projects} view={DEFAULT_VIEW} onView={() => {}} />);

    expect(screen.queryByLabelText('Project')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Origin')).toBeInTheDocument();
  });

  it('changes the project and the origin in the view', async () => {
    screenWide(false);
    const onView = vi.fn();
    const { user } = render(<RunFilters projects={projects} view={DEFAULT_VIEW} onView={onView} />);

    await user.selectOptions(screen.getByLabelText('Project'), 'web');
    await user.selectOptions(screen.getByLabelText('Origin'), 'Watch');

    expect(onView.mock.calls).toEqual([[{ project: '/code/web' }], [{ origin: 'watch' }]]);
  });
});
