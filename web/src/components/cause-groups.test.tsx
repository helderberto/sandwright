import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { CauseGroups } from './cause-groups';

const failed = (id: string, error: string) =>
  makeRun({
    id,
    name: `task-${id}`,
    status: 'failed',
    error,
    allowedActions: ['continue', 'retry', 'discard'],
  });

const runs = [
  failed('a', 'promptArgs missing for #19'),
  failed('b', 'promptArgs missing for #20'),
  failed('c', 'Sandbox failed'),
];

describe('CauseGroups', () => {
  it('shows runs that failed the same way as one group, with the count and the error', () => {
    render(<CauseGroups runs={runs} onOpen={() => undefined} />);

    const group = screen.getByRole('region', { name: '2 runs, same cause' });
    expect(within(group).getByText('promptArgs missing for #19')).toBeDefined();
    expect(within(group).getByRole('button', { name: 'task-a' })).toBeDefined();
    expect(within(group).getByRole('button', { name: 'task-b' })).toBeDefined();
    expect(screen.queryByText('Sandbox failed')).toBeNull();
  });

  it('copies one command per run', async () => {
    const { user } = render(<CauseGroups runs={runs} onOpen={() => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Copy all 2 commands' }));

    expect(await navigator.clipboard.readText()).toBe('sandwright retry a\nsandwright retry b');
  });

  it('opens a run of the group', async () => {
    const onOpen = vi.fn();
    const { user } = render(<CauseGroups runs={runs} onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'task-b' }));

    expect(onOpen).toHaveBeenCalledWith('b');
  });

  it('shows nothing when no two runs share a cause', () => {
    render(<CauseGroups runs={[runs[2] ?? makeRun()]} onOpen={() => undefined} />);

    expect(screen.queryByRole('region')).toBeNull();
  });
});
