import { makeRun } from '#/test-support';
import { PhonePage } from '@/phone-page';
import { drag, setUpPhone } from '@/test-support/phone';
import { render, screen, within } from '@/test-support/testing-library';
import { TRIAGE_RUNS } from '@/test-support/triage';

vi.mock('@/hooks/use-runs');

beforeEach(() => {
  setUpPhone();
  window.localStorage.clear();
});

describe('PhonePage', () => {
  describe('User Interactions', () => {
    it('refreshes on a pull down from the top', () => {
      const onRefresh = vi.fn();
      render(<PhonePage runs={TRIAGE_RUNS} connection="live" onRefresh={onRefresh} />);

      drag({ element: screen.getByRole('banner'), from: [100, 10], to: [105, 160] });

      expect(onRefresh).toHaveBeenCalledOnce();
    });
  });

  describe('Needs you', () => {
    it('lists the runs, opens the one tapped on its card, and goes back to the list', async () => {
      const { user } = render(<PhonePage runs={TRIAGE_RUNS} connection="live" />);

      await user.click(screen.getByRole('button', { name: /task-b/ }));
      expect(screen.getByRole('article', { name: 'task-b' })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Back to the list' }));
      expect(screen.queryByRole('article')).toBeNull();
      expect(screen.getByRole('button', { name: 'Review one by one' })).toBeInTheDocument();
    });

    it('reviews from the first run', async () => {
      const { user } = render(<PhonePage runs={TRIAGE_RUNS} connection="live" />);

      await user.click(screen.getByRole('button', { name: 'Review one by one' }));

      expect(screen.getByRole('article', { name: 'task-a' })).toBeInTheDocument();
    });
  });

  describe('Filters', () => {
    const corpore = makeRun({ id: 'o', name: 'other-task', repo: '/w/corpore', status: 'failed' });
    const done = makeRun({ id: 'd', name: 'landed-task', status: 'done' });

    it('narrows every tab to the project picked in the header', async () => {
      const { user } = render(<PhonePage runs={[...TRIAGE_RUNS, corpore]} connection="live" />);

      await user.click(screen.getByRole('button', { name: 'Project: All projects' }));
      await user.click(screen.getByRole('button', { name: /^corpore/ }));

      expect(screen.getByRole('button', { name: 'Project: corpore' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /other-task/ })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /task-a/ })).toBeNull();
    });

    it('remembers the project the next time the app opens', async () => {
      const { user, unmount } = render(
        <PhonePage runs={[...TRIAGE_RUNS, corpore]} connection="live" />,
      );
      await user.click(screen.getByRole('button', { name: 'Project: All projects' }));
      await user.click(screen.getByRole('button', { name: /^corpore/ }));
      unmount();

      render(<PhonePage runs={[...TRIAGE_RUNS, corpore]} connection="live" />);

      expect(screen.getByRole('button', { name: 'Project: corpore' })).toBeInTheDocument();
    });

    it('narrows All to one status', async () => {
      const { user } = render(<PhonePage runs={[corpore, done]} connection="live" />);

      await user.click(
        within(screen.getByRole('navigation', { name: 'Views' })).getByRole('button', {
          name: /^All/,
        }),
      );
      await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Done');

      expect(screen.getByRole('button', { name: /landed-task/ })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /other-task/ })).toBeNull();
    });
  });

  describe('Follow-ups', () => {
    it('lists the open follow-ups under Needs you, with no way to write', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          Response.json({
            followUps: [
              {
                repo: '/a',
                number: 12,
                title: 'Check by hand: Sort (#670)',
                url: 'https://github.com/me/app/issues/12',
                runId: 'run-1',
                criteria: [{ text: 'Run it on a Mac', done: false }],
              },
            ],
          }),
        ),
      );
      render(<PhonePage runs={TRIAGE_RUNS} connection="live" />);

      expect(await screen.findByText('To check: Run it on a Mac')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'It failed' })).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('does not refresh on a short pull', () => {
      const onRefresh = vi.fn();
      render(<PhonePage runs={TRIAGE_RUNS} connection="live" onRefresh={onRefresh} />);

      drag({ element: screen.getByRole('banner'), from: [100, 10], to: [105, 40] });

      expect(onRefresh).not.toHaveBeenCalled();
    });
  });
});
