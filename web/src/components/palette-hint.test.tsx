import { OPEN_PALETTE_EVENT } from '@/hooks/use-command-palette';
import { render, screen } from '@/test-support/testing-library';

import { PaletteHint } from './palette-hint';

describe('PaletteHint', () => {
  it('names the palette and its shortcut', () => {
    window.history.replaceState(null, '', '/');
    render(<PaletteHint />);
    const button = screen.getByRole('button', { name: 'Open the command palette' });
    expect(button).toHaveAttribute('aria-keyshortcuts', 'Meta+K Control+K');
  });

  it('opens the palette on click', async () => {
    window.history.replaceState(null, '', '/');
    const opened = vi.fn();
    window.addEventListener(OPEN_PALETTE_EVENT, opened);
    onTestFinished(() => {
      window.removeEventListener(OPEN_PALETTE_EVENT, opened);
    });
    const { user } = render(<PaletteHint />);
    await user.click(screen.getByRole('button', { name: 'Open the command palette' }));
    expect(opened).toHaveBeenCalledOnce();
  });

  it('is absent where there is no palette', () => {
    window.history.replaceState(null, '', '/settings');
    render(<PaletteHint />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
