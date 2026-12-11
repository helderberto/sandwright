import { render, screen } from '@/test-support/render';

import { RailHome } from './rail-home';

const withToken = () => {
  document.head.insertAdjacentHTML('beforeend', '<meta name="sandwright-csrf" content="t">');
  onTestFinished(() => document.querySelector('meta[name="sandwright-csrf"]')?.remove());
};

describe('RailHome', () => {
  it('shows every project at once', async () => {
    const onAll = vi.fn();
    const { user } = render(
      <RailHome collapsed={false} current totals="2 running" onAll={onAll} />,
    );

    await user.click(screen.getByRole('link', { name: /All projects/ }));

    expect(onAll).toHaveBeenCalled();
    expect(screen.getByText('2 running')).toBeInTheDocument();
  });

  it('adds a project from beside it on this machine', async () => {
    withToken();
    const { user } = render(<RailHome collapsed={false} current totals="" onAll={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Add a project' }));

    expect(await screen.findByLabelText('Folder or GitHub URL')).toBeInTheDocument();
  });

  it('offers no add where the page cannot write', () => {
    render(<RailHome collapsed={false} current totals="" onAll={vi.fn()} />);

    expect(screen.queryByRole('button', { name: 'Add a project' })).not.toBeInTheDocument();
  });
});
