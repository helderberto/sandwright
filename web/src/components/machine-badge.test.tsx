import { render, screen } from '@/test-support/render';

import { MachineBadge } from './machine-badge';

describe('MachineBadge', () => {
  it('names the machine', () => {
    render(<MachineBadge name="server" />);

    expect(screen.getByText('server')).toBeDefined();
  });

  it.each([undefined, ''])('shows nothing for %j', (name) => {
    render(<MachineBadge name={name} />);

    expect(screen.queryByTitle('The machine serving this dashboard')).toBeNull();
  });
});
