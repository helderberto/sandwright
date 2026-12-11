import { render, screen, within } from '@/test-support/testing-library';

import { PhoneHeader } from './phone-header';

describe('PhoneHeader', () => {
  describe('Rendering', () => {
    it("shows the live connection's state and a way to Settings", () => {
      render(<PhoneHeader connection="reconnecting" pulling={false} />);

      expect(within(screen.getByRole('banner')).getByText('Reconnecting')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
    });

    it('links the logo back to the runs', () => {
      render(<PhoneHeader connection="live" pulling={false} />);

      expect(screen.getByRole('link', { name: 'sandwright: back to runs' })).toHaveAttribute(
        'href',
        '/',
      );
    });

    it('says a pull far enough refreshes on release', () => {
      render(<PhoneHeader connection="live" pulling />);

      expect(screen.getByText('Release to refresh')).toBeInTheDocument();
    });
  });
});
