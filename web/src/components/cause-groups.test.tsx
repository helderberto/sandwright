import { shortRunId } from '#/shared';

import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { CauseGroups } from './cause-groups';

const failed = (id: string, error: string) =>
  makeRun({
    id,
    name: `task-${id}`,
    status: 'failed',
    error,
    allowedActions: ['continue', 'retry', 'discard', 'resolve'],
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

  it('shows the cause and action of a known error, with the raw error behind Details', async () => {
    const idle = (id: string) =>
      failed(id, 'Agent idle for 1800 seconds. Increase the idleTimeoutSeconds option.');
    const { user } = render(<CauseGroups runs={[idle('a'), idle('b')]} onOpen={() => undefined} />);

    const group = screen.getByRole('region', { name: '2 runs, same cause' });
    expect(within(group).getByText('The agent went quiet for 30 minutes')).toBeVisible();
    expect(
      within(group).getByText(
        'Retry it; if the task needs long silent steps, raise idleTimeoutSeconds',
      ),
    ).toBeVisible();
    const raw = within(group).getByText(/Increase the idleTimeoutSeconds/);
    expect(raw).not.toBeVisible();

    await user.click(within(group).getByText('Details'));

    expect(raw).toBeVisible();
  });

  it('copies one command per run', async () => {
    const { user } = render(<CauseGroups runs={runs} onOpen={() => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Copy all 2 commands' }));

    expect(await navigator.clipboard.readText()).toBe(
      `sandwright retry ${shortRunId('a')}\nsandwright retry ${shortRunId('b')}`,
    );
  });

  it('opens a run of the group', async () => {
    const onOpen = vi.fn();
    const { user } = render(<CauseGroups runs={runs} onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'task-b' }));

    expect(onOpen).toHaveBeenCalledWith('b');
  });

  it('resolves every run of the group that allows it, with the reason', async () => {
    const onResolve = vi.fn().mockResolvedValue(undefined);
    const group = [
      ...runs,
      { ...failed('d', 'promptArgs missing for #21'), allowedActions: ['retry' as const] },
    ];
    const { user } = render(
      <CauseGroups runs={group} onOpen={() => undefined} onResolve={onResolve} />,
    );

    await user.type(screen.getByLabelText('Reason (optional)'), 'fixed in 0.10.1');
    await user.click(screen.getByRole('button', { name: 'Resolve all 2' }));

    expect(screen.getByRole('group', { name: 'Resolve 2 runs?' })).toBeInTheDocument();
    expect(onResolve).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(onResolve).toHaveBeenCalledWith(['a', 'b'], 'fixed in 0.10.1');
  });

  it.each([
    ['Retry all 2', 'Retry 2 runs?', 'retry'],
    [
      'Discard all 2',
      'Discard 2 runs? Their branches and unmerged commits are deleted.',
      'discard',
    ],
  ] as const)('%s, once the count is confirmed', async (label, question, action) => {
    const onBulk = vi.fn().mockResolvedValue(undefined);
    const group = [
      ...runs,
      { ...failed('d', 'promptArgs missing for #21'), allowedActions: ['resolve' as const] },
    ];
    const { user } = render(<CauseGroups runs={group} onOpen={() => undefined} onBulk={onBulk} />);

    await user.click(screen.getByRole('button', { name: label }));

    expect(screen.getByRole('group', { name: question })).toBeInTheDocument();
    expect(onBulk).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(onBulk).toHaveBeenCalledWith({ action, ids: ['a', 'b'] });
  });

  it('lists the runs a Retry all acts on in its confirm', async () => {
    const { user } = render(
      <CauseGroups
        runs={runs}
        onOpen={() => undefined}
        onBulk={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Retry all 2' }));

    const confirm = screen.getByRole('group', { name: 'Retry 2 runs?' });
    expect(within(confirm).getByRole('list')).toHaveTextContent('task-atask-b');
  });

  it('offers Continue all, not Retry all, when the cause recommends continuing', async () => {
    const onBulk = vi.fn().mockResolvedValue(undefined);
    const budget = [failed('a', 'Budget exceeded'), failed('b', 'Budget exceeded')];
    const { user } = render(<CauseGroups runs={budget} onOpen={() => undefined} onBulk={onBulk} />);

    expect(screen.queryByRole('button', { name: /Retry all/ })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Continue all 2' }));
    const confirm = screen.getByRole('group', { name: 'Continue 2 runs?' });
    expect(
      within(confirm)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['task-a', 'task-b']);
    await user.click(within(confirm).getByRole('button', { name: 'Confirm' }));

    expect(onBulk).toHaveBeenCalledWith({ action: 'continue', ids: ['a', 'b'] });
  });

  it('offers neither when the cause recommends resolving', () => {
    const held = (id: string) => failed(id, 'Not published: it changes .github/workflows/ci.yml');
    render(<CauseGroups runs={[held('a'), held('b')]} onOpen={() => undefined} onBulk={vi.fn()} />);

    expect(screen.queryByRole('button', { name: /Retry all|Continue all/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Discard all 2' })).toBeInTheDocument();
  });

  it('offers no Retry all or Discard all when the dashboard cannot write', () => {
    render(<CauseGroups runs={runs} onOpen={() => undefined} />);

    expect(screen.queryByRole('button', { name: /Retry all|Discard all/ })).toBeNull();
  });

  it('offers no Resolve all when the dashboard cannot write', () => {
    render(<CauseGroups runs={runs} onOpen={() => undefined} />);

    expect(screen.queryByRole('button', { name: /Resolve all/ })).toBeNull();
  });

  it('shows nothing when no two runs share a cause', () => {
    render(<CauseGroups runs={[runs[2] ?? makeRun()]} onOpen={() => undefined} />);

    expect(screen.queryByRole('region')).toBeNull();
  });
});
