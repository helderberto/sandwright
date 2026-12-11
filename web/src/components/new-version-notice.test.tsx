import { render, screen } from '@/test-support/render';

import { NewVersionNotice } from './new-version-notice';

const healthOf = (build: string) => ({
  ok: true as const,
  version: '1.0.0',
  installed: '1.0.0',
  outdated: false,
  build,
});

describe('NewVersionNotice', () => {
  it('stays hidden while the server serves the build the page loaded', () => {
    const { rerender } = render(<NewVersionNotice health={healthOf('a')} />);
    rerender(<NewVersionNotice health={healthOf('a')} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('offers a reload once the server serves a new build', async () => {
    const reload = vi.fn();
    const { rerender, user } = render(<NewVersionNotice health={healthOf('a')} reload={reload} />);
    rerender(<NewVersionNotice health={healthOf('b')} reload={reload} />);

    expect(screen.getByRole('status')).toHaveTextContent('A new version of the dashboard is ready');
    await user.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalled();
  });

  it('can be put off until the next launch', async () => {
    const { rerender, user } = render(<NewVersionNotice health={healthOf('a')} />);
    rerender(<NewVersionNotice health={healthOf('b')} />);

    await user.click(screen.getByRole('button', { name: 'Later' }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
