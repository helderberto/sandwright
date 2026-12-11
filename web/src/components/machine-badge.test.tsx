import { render, screen } from '@/test-support/render';

import { MachineBadge } from './machine-badge';

describe('MachineBadge', () => {
  it('names the machine', () => {
    render(<MachineBadge name="server" />);

    expect(screen.getByText('server')).toBeDefined();
  });

  it('shows nothing when the machine has no name', () => {
    const { container } = render(<MachineBadge name="" />);

    expect(container).toBeEmptyDOMElement();
  });
});
