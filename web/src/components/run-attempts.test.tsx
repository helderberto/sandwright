import { makeRun, runById, triaged } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { RunAttempts } from './run-attempts';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const issue = { number: 7, title: 'Dark mode' };
const prUrl = 'https://github.com/me/app/pull/12';

const runs = triaged([
  makeRun({ id: 'r1', issue, status: 'failed', commits: 0, queuedAt: '2026-01-10T09:00:00.000Z' }),
  makeRun({ id: 'r2', issue, status: 'stopped', commits: 1, queuedAt: '2026-01-10T10:00:00.000Z' }),
  makeRun({ id: 'r3', issue, status: 'done', prUrl, queuedAt: '2026-01-10T11:00:00.000Z' }),
]);
const first = runById({ runs, id: 'r1' });
const second = runById({ runs, id: 'r2' });

describe('RunAttempts', () => {
  describe('Rendering', () => {
    it('lists every attempt at the task, newest first', () => {
      render(<RunAttempts run={second} runs={runs} now={NOW} onOpen={vi.fn()} />);

      const items = within(screen.getByRole('list', { name: 'Attempts' })).getAllByRole('listitem');

      expect(items.map((item) => item.textContent)).toEqual([
        expect.stringMatching(/^Done.*1h ago.*3 commits.*Pull request/),
        expect.stringMatching(/^Stopped.*2h ago.*1 commit.*This run/),
        expect.stringMatching(/^Failed.*3h ago.*0 commits/),
      ]);
    });

    it('links the pull request of an attempt', () => {
      render(<RunAttempts run={second} runs={runs} now={NOW} onOpen={vi.fn()} />);

      expect(screen.getByRole('link', { name: 'Pull request of r3' })).toHaveAttribute(
        'href',
        prUrl,
      );
    });

    it('marks the open run, which has nothing to open', () => {
      render(<RunAttempts run={second} runs={runs} now={NOW} onOpen={vi.fn()} />);

      expect(screen.getByRole('listitem', { current: true })).toHaveTextContent(/^Stopped/);
      expect(screen.queryByRole('button', { name: /Open r2/ })).not.toBeInTheDocument();
    });

    it('shows nothing for a run alone in its task', () => {
      const run = makeRun();
      const { container } = render(
        <RunAttempts run={run} runs={[run]} now={NOW} onOpen={vi.fn()} />,
      );

      expect(container).toBeEmptyDOMElement();
    });
  });

  describe('User Interactions', () => {
    it('opens another attempt in the drawer', async () => {
      const onOpen = vi.fn();
      const { user } = render(<RunAttempts run={first} runs={runs} now={NOW} onOpen={onOpen} />);

      await user.click(screen.getByRole('button', { name: 'Open r3: Done, 1h ago, 3 commits' }));

      expect(onOpen).toHaveBeenCalledWith('r3');
    });

    it('reaches each attempt and its pull request by tab', async () => {
      const { user } = render(<RunAttempts run={first} runs={runs} now={NOW} onOpen={vi.fn()} />);

      await user.tab();
      expect(screen.getByRole('button', { name: /Open r3/ })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('link', { name: 'Pull request of r3' })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: /Open r2/ })).toHaveFocus();
    });
  });
});
