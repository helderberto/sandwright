import { render, screen } from '@/test-support/render';

import { ConnectionIndicator } from './connection-indicator';

describe('ConnectionIndicator', () => {
  it('shows the dot alone on a narrow screen, so its width never changes, and says the state', () => {
    render(<ConnectionIndicator connection="reconnecting" />);

    const label = screen.getByText('Reconnecting');
    expect(label.className).toContain('sr-only');
    expect(label.className).toContain('sm:not-sr-only');
    expect(screen.getByRole('status')).toHaveTextContent('Reconnecting');
  });
});
