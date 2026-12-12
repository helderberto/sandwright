// @vitest-environment jsdom
import { render, screen } from '@/test-support/testing-library';
import { READ_ONLY } from '@/lib/palette-items';
import { setProjectWatch } from '@/lib/project-watch';

import { ProjectWatchToggle } from './project-watch-toggle';

vi.mock('@/lib/project-watch', () => ({ setProjectWatch: vi.fn() }));

const toggle = ({
  token = 'tok',
  onChange = vi.fn(),
}: { token?: string | null; onChange?: () => void } = {}) =>
  render(
    <ProjectWatchToggle id="id1" name="app" paused={false} token={token} onChange={onChange} />,
  );

describe('ProjectWatchToggle', () => {
  it('is disabled and says why in a read-only session', () => {
    toggle({ token: null });

    const button = screen.getByRole('button', { name: 'Pause app' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('title', READ_ONLY);
  });

  it('pauses the project and reports the new state', async () => {
    vi.mocked(setProjectWatch).mockResolvedValueOnce(true);
    const onChange = vi.fn();
    const { user } = toggle({ onChange });

    await user.click(screen.getByRole('button', { name: 'Pause app' }));

    expect(setProjectWatch).toHaveBeenCalledWith({ id: 'id1', action: 'pause', token: 'tok' });
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('keeps the state when the dashboard refuses', async () => {
    vi.mocked(setProjectWatch).mockResolvedValueOnce(false);
    const onChange = vi.fn();
    const { user } = toggle({ onChange });

    await user.click(screen.getByRole('button', { name: 'Pause app' }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
