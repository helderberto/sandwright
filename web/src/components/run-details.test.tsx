import { shortRunId } from '#/shared';

import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunDetails } from './run-details';

const now = Date.parse('2026-01-10T10:20:00.000Z');

describe('RunDetails', () => {
  it('shows the tokens in and out when the agent reports them', () => {
    const run = makeRun({ usage: { inputTokens: 12_345, outputTokens: 2_500 } });

    render(<RunDetails run={run} now={now} />);

    expect(screen.getByText('Tokens')).toBeDefined();
    expect(screen.getByText('12.3k in, 2.5k out')).toBeDefined();
  });

  it('shows which agent ran', () => {
    render(<RunDetails run={makeRun({ agent: 'codex' })} now={now} />);

    expect(screen.getByText('Agent')).toBeDefined();
    expect(screen.getByText('codex')).toBeDefined();
  });

  it('hides usage when none is reported', () => {
    render(<RunDetails run={makeRun()} now={now} />);

    expect(screen.queryByText('Tokens')).toBeNull();
  });

  it("shows the run's estimated cost, summed over its passes", () => {
    const pass = {
      number: 1,
      reason: 'first',
      prompt: 'Fix it.',
      startedAt: '2026-01-10T10:00:00.000Z',
      endedAt: null,
    } as const;
    const run = makeRun({
      passes: [
        { ...pass, costUsd: 0.5 },
        { ...pass, number: 2, costUsd: 0.25 },
      ],
    });

    render(<RunDetails run={run} now={now} />);

    expect(screen.getByText('Cost')).toBeDefined();
    expect(screen.getByText('$0.75, estimated, at list price')).toBeDefined();
  });

  it('hides the cost when no pass reported one', () => {
    render(<RunDetails run={makeRun()} now={now} />);

    expect(screen.queryByText('Cost')).toBeNull();
  });

  it('shows the short id with a copy button', () => {
    render(<RunDetails run={makeRun({ id: 'sandwright-dark-mode-20260110-1000' })} now={now} />);

    expect(screen.getByText(shortRunId('sandwright-dark-mode-20260110-1000'))).toBeDefined();
    expect(screen.getByRole('button', { name: 'Copy run id' })).toBeDefined();
  });

  it('shows the branch with a copy button', () => {
    render(<RunDetails run={makeRun()} now={now} />);

    expect(screen.getByText('sandwright/dark-mode-20260110-1000')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Copy branch' })).toBeDefined();
  });

  it('shows whether the new tests fail without the change', () => {
    render(<RunDetails run={makeRun({ failFirst: { failed: 3, total: 4 } })} now={now} />);

    expect(screen.getByText('New tests fail without the change')).toBeDefined();
    expect(screen.getByText('yes (3 of 4 failed on the default branch)')).toBeDefined();
  });

  it('hides the fail-first step when it was skipped', () => {
    render(<RunDetails run={makeRun()} now={now} />);

    expect(screen.queryByText('New tests fail without the change')).toBeNull();
  });
});
