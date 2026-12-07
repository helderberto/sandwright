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

  it("lists the key that opens a focused project card's actions", () => {
    render(<ShortcutsDialog open onOpenChange={() => undefined} />);

    const group = within(screen.getByRole('region', { name: 'Dashboard' }));
    expect(group.getByText('Actions for the focused project card')).toBeInTheDocument();
    expect(group.getByText('.')).toBeInTheDocument();
  });

  it('lists the keys that step through projects', () => {
    render(<ShortcutsDialog open onOpenChange={() => undefined} />);

    const group = within(screen.getByRole('region', { name: 'Projects' }));
    expect(group.getByText('Previous project, next project')).toBeInTheDocument();
    expect(group.getByText('All projects')).toBeInTheDocument();
    ['[', ']', '0'].forEach((key) => {
      expect(group.getByText(key)).toBeInTheDocument();
    });
  });

  it('lists the key that collapses the projects rail', () => {
    render(<ShortcutsDialog open onOpenChange={() => undefined} />);

    const group = within(screen.getByRole('region', { name: 'Dashboard' }));
    expect(group.getByText('Collapse or expand the projects rail')).toBeInTheDocument();
    expect(group.getByText('b')).toBeInTheDocument();
  });

  it('lists triage mode and its keys', () => {
    render(<ShortcutsDialog open onOpenChange={() => undefined} />);

    const group = within(screen.getByRole('region', { name: 'Triage mode' }));
    expect(group.getByText('Open triage, on Needs attention')).toBeInTheDocument();
    ['t', 'c', 'r', 'e', 'x', 'n', 'p', 'Esc'].forEach((key) => {
      expect(group.getByText(key)).toBeInTheDocument();
    });
  });
});
