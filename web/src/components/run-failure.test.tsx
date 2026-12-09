import { shortRunId } from '#/shared';

import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/render';

import { RunFailure } from './run-failure';

const failed = makeRun({
  id: 'r1',
  status: 'failed',
  error: 'Sandbox failed to start:\nseatbelt refused the profile',
  allowedActions: ['continue', 'retry', 'discard'],
});

describe('RunFailure', () => {
  it('copies the full error', async () => {
    const { user } = render(<RunFailure run={failed} lines={[]} />);

    await user.click(screen.getByRole('button', { name: 'Copy error' }));

    expect(await navigator.clipboard.readText()).toBe(failed.error);
  });

  it('tells a held run to read the branch and push it yourself', () => {
    const held = makeRun({
      status: 'done',
      error: 'Not published: it changes .github/ci.yml',
      allowedActions: ['retry', 'discard', 'resolve'],
    });
    render(<RunFailure run={held} lines={[]} />);

    const step = screen.getByRole('region', { name: 'Next step' });
    expect(within(step).getByText('held: read the branch, then push it yourself')).toBeVisible();
  });

  it('suggests sandwright run --pr for a conflicting pull request', () => {
    const conflicting = makeRun({
      status: 'incomplete',
      prUrl: 'https://github.com/me/app/pull/84',
      error: 'Not merged: the branch conflicts with origin/main',
      allowedActions: ['continue', 'discard'],
    });
    render(<RunFailure run={conflicting} lines={[]} />);

    const step = screen.getByRole('region', { name: 'Next step' });
    expect(within(step).getByText('sandwright run --pr 84')).toBeVisible();
  });

  it('shows the cause and action, with the raw error behind Details', async () => {
    const stopped = makeRun({
      id: 'r3',
      status: 'stopped',
      error: 'Stopped with sandwright stop',
      allowedActions: ['continue', 'discard'],
    });
    const { user } = render(<RunFailure run={stopped} lines={[]} />);

    const alert = screen.getByRole('alert');
    expect(within(alert).getByText('You stopped it')).toBeVisible();
    expect(within(alert).getByText('Continue, or discard')).toBeVisible();
    expect(within(alert).getByText('Stopped with sandwright stop')).not.toBeVisible();

    await user.click(within(alert).getByText('Details'));

    expect(within(alert).getByText('Stopped with sandwright stop')).toBeVisible();
  });

  it('suggests the next command, with a copy button for each', async () => {
    const { user } = render(<RunFailure run={failed} lines={[]} />);

    const next = screen.getByRole('region', { name: 'Next step' });
    expect(within(next).getByText('infra: fix the cause, then retry')).toBeDefined();
    expect(within(next).getByText(`sandwright retry ${shortRunId('r1')}`)).toBeDefined();
    expect(within(next).getByText(`sandwright discard ${shortRunId('r1')}`)).toBeDefined();

    await user.click(
      within(next).getByRole('button', { name: `Copy sandwright retry ${shortRunId('r1')}` }),
    );

    expect(await navigator.clipboard.readText()).toBe(`sandwright retry ${shortRunId('r1')}`);
  });

  it('copies a block for Claude Code with the log', async () => {
    const { user } = render(<RunFailure run={failed} lines={['last line']} />);

    await user.click(screen.getByRole('button', { name: 'Copy for Claude' }));

    const block = await navigator.clipboard.readText();
    expect(block).toContain('Run: r1');
    expect(block).toContain('last line');
  });

  it('suggests a step for a run that needs attention without an error', () => {
    render(
      <RunFailure
        run={makeRun({ id: 'r2', status: 'stopped', allowedActions: ['continue', 'discard'] })}
        lines={[]}
      />,
    );

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText(`sandwright continue ${shortRunId('r2')}`)).toBeDefined();
  });

  it('shows nothing for a run that is done without an error', () => {
    render(<RunFailure run={makeRun()} lines={[]} />);

    expect(screen.queryByRole('region', { name: 'Next step' })).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
