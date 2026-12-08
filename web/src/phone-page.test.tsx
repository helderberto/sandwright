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

  describe('Edge Cases', () => {
    it('does not refresh on a short pull', () => {
      const onRefresh = vi.fn();
      render(<PhonePage runs={TRIAGE_RUNS} connection="live" onRefresh={onRefresh} />);

      drag({ element: screen.getByRole('banner'), from: [100, 10], to: [105, 40] });

      expect(onRefresh).not.toHaveBeenCalled();
    });
  });
});
