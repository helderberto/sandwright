import { render, screen } from '@/test-support/render';

import { ReadinessBanner } from './readiness-banner';

describe('ReadinessBanner', () => {
  describe('Rendering', () => {
    it('names each failing check with its reason', () => {
      render(
        <ReadinessBanner
          failing={[
            { name: 'gh', ok: false, reason: 'not signed in' },
            { name: 'login:claude', ok: false, reason: 'not logged in' },
          ]}
        />,
      );

      const notice = screen.getByRole('status');
      expect(notice).toHaveTextContent('sandwright is not ready');
      expect(notice).toHaveTextContent('gh: not signed in');
      expect(notice).toHaveTextContent('login:claude: not logged in');
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing when no check fails, or an older server sends none', () => {
      const { rerender } = render(<ReadinessBanner failing={[]} />);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();

      rerender(<ReadinessBanner failing={undefined} />);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });
});
