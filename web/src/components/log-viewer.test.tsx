import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { LogViewer } from './log-viewer';

const WORKTREE = '/Users/me/code/my-app/.sandcastle/worktrees/sandwright-dark-mode-20260110-1000';
const LINES = [
  'Reading the code.',
  `Bash(cd ${WORKTREE} && cat <<'EOF' > notes.md`,
  'hello',
  'EOF)',
  'sandwright: check: npm test',
  '1 failed',
  'sandwright: exit 1: npm test',
];

const renderViewer = () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ lines: LINES })));
  return render(<LogViewer run={makeRun()} follow={false} onFollowChange={() => undefined} />);
};

describe('LogViewer', () => {
  it('shows agent text, a folded tool call and a check result as steps', async () => {
    renderViewer();

    expect(await screen.findByText('Reading the code.')).toBeDefined();
    expect(
      screen.getByRole('button', { name: /cd <worktree> && cat/ }).getAttribute('aria-expanded'),
    ).toBe('false');
    expect(screen.getByText('Check npm test: failed, exit 1')).toBeDefined();
    expect(screen.queryByText(WORKTREE, { exact: false })).toBeNull();
  });

  it('opens a folded tool call on click', async () => {
    const { user } = renderViewer();

    await user.click(await screen.findByRole('button', { name: /cd <worktree> && cat/ }));

    expect(screen.getByText(/hello/)).toBeDefined();
  });

  it('switches to the raw log and back', async () => {
    const { user } = renderViewer();
    await screen.findByText('Reading the code.');

    await user.click(screen.getByRole('button', { name: 'Raw' }));

    expect(screen.getByText(LINES.join('\n'), { normalizer: (text) => text })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Raw' }).getAttribute('aria-pressed')).toBe('true');

    await user.click(screen.getByRole('button', { name: 'Raw' }));

    expect(screen.getByText('Check npm test: failed, exit 1')).toBeDefined();
  });
});
