import { makeRun } from '#/test-support';
import { openBranches } from '@/lib/open-branches';
import { render, screen } from '@/test-support/render';

import { OpenBranchList } from './open-branch-list';

const PR = 'https://github.com/o/r/pull/9';

const branches = (count: number) =>
  openBranches(
    Array.from({ length: count }, (_, i) =>
      makeRun({ id: `r${i}`, branch: `feat/${i}`, status: 'done', commits: 1, prUrl: PR }),
    ),
  );

describe('OpenBranchList', () => {
  it('says what to do with each branch, and links its page', () => {
    render(<OpenBranchList branches={branches(1)} onOpen={vi.fn()} />);

    expect(screen.getByText('Review and merge PR #9')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'PR #9' })).toHaveAttribute('href', PR);
  });

  it("opens the branch's run", async () => {
    const onOpen = vi.fn();
    const { user } = render(<OpenBranchList branches={branches(1)} onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'Open feat/0' }));

    expect(onOpen).toHaveBeenCalledWith('r0');
  });

  it('shows the first five, and the rest on request', async () => {
    const { user } = render(<OpenBranchList branches={branches(8)} onOpen={vi.fn()} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    await user.click(screen.getByRole('button', { name: 'Show all 8 branches' }));

    expect(screen.getAllByRole('listitem')).toHaveLength(8);
  });

  it('counts the branches in each state', () => {
    render(<OpenBranchList branches={branches(3)} onOpen={vi.fn()} />);

    expect(
      screen.getByRole('heading', { name: 'Open branches 3 · 3 PR open' }),
    ).toBeInTheDocument();
  });
});
