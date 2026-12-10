import { useState } from 'react';

import { makeRun } from '#/test-support';
import { buildItems } from '@/lib/palette-items';
import { render, screen, within } from '@/test-support/testing-library';

import { CommandPalette } from './command-palette';

const RUNS = [
  makeRun({ id: 'aaa111', name: 'billing', branch: 'sandwright/billing', allowedActions: [] }),
  makeRun({
    id: 'bbb222',
    name: 'search',
    branch: 'sandwright/41-search',
    allowedActions: ['retry'],
  }),
];

const setup = (canWrite = true) => {
  const onRun = vi.fn();
  const onOpenChange = vi.fn();
  const items = buildItems({ runs: RUNS, selected: RUNS[1] ?? null, canWrite });
  const view = render(
    <>
      <button type="button">before</button>
      <CommandPalette open items={items} onRun={onRun} onOpenChange={onOpenChange} />
    </>,
  );
  return { ...view, onRun, onOpenChange };
};

const box = () => screen.getByRole('combobox', { name: 'Search runs, projects and actions' });

describe('CommandPalette', () => {
  it('is a labelled dialog with a combobox over a listbox', () => {
    setup();
    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();
    expect(box()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox', { name: 'Results' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Runs' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Actions' })).toBeInTheDocument();
  });

  it('focuses the search box and selects the first result', () => {
    setup();
    expect(box()).toHaveFocus();
    const [first] = screen.getAllByRole('option');
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(box()).toHaveAttribute('aria-activedescendant', first?.id);
  });

  it('filters as you type', async () => {
    const { user } = setup();
    await user.type(box(), '41-search');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: /search/ })).toBeInTheDocument();
  });

  it('says so when nothing matches', async () => {
    const { user } = setup();
    await user.type(box(), 'zzzz');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByText('No results')).toBeInTheDocument();
  });

  it('moves with the arrow keys and runs with Enter', async () => {
    const { user, onRun, onOpenChange } = setup();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onRun).toHaveBeenCalledExactlyOnceWith({ kind: 'run', id: 'bbb222' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('wraps around at the top', async () => {
    const { user } = setup();
    await user.keyboard('{ArrowUp}');
    const options = screen.getAllByRole('option');
    expect(options.at(-1)).toHaveAttribute('aria-selected', 'true');
  });

  it('runs an option on click', async () => {
    const { user, onRun } = setup();
    await user.click(screen.getByRole('option', { name: /Switch theme/ }));
    expect(onRun).toHaveBeenCalledExactlyOnceWith({ kind: 'theme' });
  });

  it('closes on Escape', async () => {
    const { user, onOpenChange } = setup();
    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows an unavailable action disabled with its reason, and does not run it', async () => {
    const { user, onRun } = setup();
    const stop = screen.getByRole('option', { name: /Stop the selected run/ });
    expect(stop).toHaveAttribute('aria-disabled', 'true');
    expect(within(stop).getByText('The selected run does not allow it')).toBeInTheDocument();
    await user.click(stop);
    expect(onRun).not.toHaveBeenCalled();
  });

  it('disables writes in a read-only session, with the reason', async () => {
    const { user, onRun } = setup(false);
    const retry = screen.getByRole('option', { name: /Retry the selected run/ });
    expect(retry).toHaveAttribute('aria-disabled', 'true');
    expect(within(retry).getByText(/Read-only here/)).toBeInTheDocument();
    await user.type(box(), 'retry{Enter}');
    expect(onRun).not.toHaveBeenCalled();
  });

  it('returns focus to where it was when it closes', async () => {
    const Host = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            before
          </button>
          <CommandPalette open={open} items={[]} onRun={vi.fn()} onOpenChange={setOpen} />
        </>
      );
    };
    const { user } = render(<Host />);
    await user.click(screen.getByRole('button', { name: 'before' }));
    expect(box()).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'before' })).toHaveFocus();
  });
});
