import { PhonePage } from '@/phone-page';
import { drag, setUpPhone } from '@/test-support/phone';
import { render, screen } from '@/test-support/testing-library';
import { TRIAGE_RUNS } from '@/test-support/triage';

vi.mock('@/hooks/use-runs');

beforeEach(setUpPhone);

describe('PhonePage', () => {
  describe('User Interactions', () => {
    it('refreshes on a pull down from the top', () => {
      const onRefresh = vi.fn();
      render(<PhonePage runs={TRIAGE_RUNS} connection="live" onRefresh={onRefresh} />);

      drag({ element: screen.getByRole('banner'), from: [100, 10], to: [105, 160] });

      expect(onRefresh).toHaveBeenCalledOnce();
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
