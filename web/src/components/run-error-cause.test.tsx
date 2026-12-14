import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunErrorCause } from './run-error-cause';

const idle =
  'Agent idle for 1800 seconds — no output received. Increase the idleTimeoutSeconds option.';

describe('RunErrorCause', () => {
  it('asks for an answer when the run is blocked on a question', () => {
    render(<RunErrorCause run={makeRun({ status: 'blocked', error: 'Pick a timeout.' })} />);

    expect(screen.getByText('Answer it, then continue')).toBeVisible();
  });

  it('says a plan waits for approval and how to approve it', () => {
    render(
      <RunErrorCause run={makeRun({ status: 'blocked', error: 'Plan for approval: 1. Do x' })} />,
    );

    expect(screen.getByText('Plan waiting for your approval')).toBeVisible();
    expect(screen.getByText(/\+1, heart, hooray or rocket reaction/)).toBeVisible();
    expect(screen.getByText(/plan-ok/)).toBeVisible();
    expect(screen.queryByText('Answer it, then continue')).toBeNull();
  });

  it('shows the cause and its action, not the raw error', () => {
    render(<RunErrorCause run={makeRun({ status: 'failed', error: idle })} />);

    expect(screen.getByText('The agent went quiet for 30 minutes')).toBeVisible();
    expect(
      screen.getByText('Retry it; if the task needs long silent steps, raise idleTimeoutSeconds'),
    ).toBeVisible();
    expect(screen.getByText(idle)).not.toBeVisible();
  });

  it('sets the next step in foreground weight with an arrow, not Clay', () => {
    render(<RunErrorCause run={makeRun({ status: 'failed', error: idle })} />);

    const line = screen.getByText(/^Next:/).closest('p');
    expect(line?.className).toContain('font-medium');
    expect(line?.className).not.toMatch(/primary|clay|running/);
    expect(line?.querySelector('svg')).not.toBeNull();
  });

  it('shows the raw error behind Details', async () => {
    const { user } = render(<RunErrorCause run={makeRun({ status: 'failed', error: idle })} />);

    await user.click(screen.getByText('Details'));

    expect(screen.getByText(idle)).toBeVisible();
  });

  it("names the batch's budget and where it was set", () => {
    const batch = {
      position: 1,
      size: 1,
      merge: true,
      budgetEndsAt: null,
      budget: { ms: 7_200_000, source: 'project' as const },
    };

    render(<RunErrorCause run={makeRun({ status: 'stopped', error: 'Budget exceeded', batch })} />);

    expect(
      screen.getByText("The batch's time budget (2h, from the project config) ran out"),
    ).toBeVisible();
  });

  it('shows an unknown error as it is, with a retry and no Details', () => {
    render(<RunErrorCause run={makeRun({ status: 'failed', error: 'Something odd' })} />);

    expect(screen.getByText('Something odd')).toBeVisible();
    expect(screen.getByText('Retry')).toBeVisible();
    expect(screen.queryByText('Details')).toBeNull();
  });
});
