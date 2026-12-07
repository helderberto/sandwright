import { render, screen, within } from '@/test-support/render';

import { ShortcutsDialog } from './shortcuts-dialog';

describe('ShortcutsDialog', () => {
  it('lists the run action keys', () => {
    render(<ShortcutsDialog open onOpenChange={() => undefined} />);

    const group = within(screen.getByRole('region', { name: 'Run actions' }));
    expect(group.getByText('Stop the selected run')).toBeInTheDocument();
    ['s', 'r', 'C', 'x'].forEach((key) => {
      expect(group.getByText(key)).toBeInTheDocument();
    });
  });
});
