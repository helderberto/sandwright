import { render, screen } from '@/test-support/render';

import { EmptyState, NoMatches, NothingNeedsYou } from './states';

describe('EmptyState', () => {
  it('says there are no runs and names the command that starts a batch', () => {
    render(<EmptyState />);

    expect(screen.getByRole('heading', { name: 'No runs yet' })).toBeInTheDocument();
    expect(screen.getByText('sandwright run --issues')).toBeInTheDocument();
    expect(screen.getByText('agent-ready')).toBeInTheDocument();
  });
});

describe('NothingNeedsYou', () => {
  it('says all is clear: every run landed or is still working', () => {
    render(<NothingNeedsYou />);

    expect(
      screen.getByRole('heading', { name: 'Nothing needs you: all clear' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Every run landed or is still working.')).toBeInTheDocument();
  });
});

describe('NoMatches', () => {
  it('clears search and filters from its button', async () => {
    const onReset = vi.fn();
    const { user } = render(<NoMatches onReset={onReset} />);

    expect(screen.getByRole('heading', { name: 'No runs match' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }));

    expect(onReset).toHaveBeenCalledOnce();
  });
});
