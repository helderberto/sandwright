import { render, screen } from '@/test-support/render';

import { Pill } from './project-pill';

describe('Pill', () => {
  it('names the state, with the live pulse while running', () => {
    render(<Pill state="running" />);

    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Live' })).toBeInTheDocument();
  });

  it('has no pulse for another state', () => {
    render(<Pill state="paused" />);

    expect(screen.getByText('Paused')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Live' })).toBeNull();
  });
});
