import { render, screen } from '@/test-support/render';

import { RunWork } from './run-work';

const work = {
  baseBranch: 'main',
  commits: [
    { sha: 'a1b2c3d', subject: 'feat: add the drawer' },
    { sha: 'e4f5a6b', subject: 'fix: fold long calls' },
  ],
  files: 3,
  added: 120,
  removed: 8,
};

describe('RunWork', () => {
  it('lists each commit subject in order, with the totals against the base', () => {
    render(<RunWork work={work} />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'feat: add the drawer',
      'fix: fold long calls',
    ]);
    expect(screen.getByText('3 files changed, +120 −8 against main')).toBeDefined();
  });

  it('says so before the first commit', () => {
    render(<RunWork work={{ ...work, commits: [], files: 0, added: 0, removed: 0 }} />);

    expect(screen.getByText('No commits yet against main')).toBeDefined();
  });

  it('renders nothing when the work is unknown', () => {
    const { container } = render(<RunWork work={null} />);

    expect(container.textContent).toBe('');
  });
});
