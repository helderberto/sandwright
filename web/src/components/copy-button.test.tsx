import { render, screen } from '@/test-support/render';

import { CopyButton } from './copy-button';

describe('CopyButton', () => {
  it('copies its value from the keyboard and announces it', async () => {
    const { user } = render(<CopyButton value="sandwright retry r1" label="Copy command" />);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Copy command' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(await navigator.clipboard.readText()).toBe('sandwright retry r1');
    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeDefined();
  });

  it('shows its text when given one', () => {
    render(<CopyButton value="x" label="Copy for Claude" text="Copy for Claude" />);

    expect(screen.getByRole('button', { name: 'Copy for Claude' })).toHaveTextContent(
      'Copy for Claude',
    );
  });
});
