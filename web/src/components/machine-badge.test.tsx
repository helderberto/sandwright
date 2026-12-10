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

  it('holds the badge width while the name is unknown, and uses the same width once it arrives', () => {
    const { container, rerender } = render(<MachineBadge name={undefined} />);
    const slot = container.querySelector('[data-skeleton="machine"]');
    expect(slot).not.toBeNull();
    expect(screen.queryByTitle('The machine serving this dashboard')).toBeNull();

    rerender(<MachineBadge name="server" />);

    const badge = screen.getByTitle('The machine serving this dashboard');
    expect(badge.className).toContain('sm:w-36');
    expect(slot?.className).toContain('sm:w-36');
  });
});
